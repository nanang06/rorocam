/**
 * DAFTAR FRAME BAWAAN (ALA FUNCAM)
 * - baseSrc: nama file tanpa ekstensi (otomatis mendeteksi .png, .jpg, .jpeg, .webp)
 * - takeCount: jumlah foto yang perlu diambil/diupload (3x foto untuk Double Strip)
 * - slots: koordinat presisi masing-masing lubang dalam skala 0.0 - 1.0
 */
const PRESET_FRAMES = [
  {
    id: "roro-double-strip",
    name: "Roro's 23rd Double Strip",
    badge: "3x Foto • 6 Slot Acak",
    type: "image",
    isDoubleStrip: true,
    baseSrc: "frames/brand",
    takeCount: 3,
    canvasW: 1200,
    canvasH: 1800,
    slots: [
      // Strip Kiri (Siku Tajam -> urutan asli 1, 2, 3)
      { x: 0.02, y: 0.101, w: 0.456, h: 0.214, radius: 0 },
      { x: 0.02, y: 0.326, w: 0.456, h: 0.214, radius: 0 },
      { x: 0.02, y: 0.551, w: 0.456, h: 0.214, radius: 0 },
      // Strip Kanan (Siku Tajam -> urutan acak)
      { x: 0.514, y: 0.101, w: 0.456, h: 0.214, radius: 0 },
      { x: 0.514, y: 0.326, w: 0.456, h: 0.214, radius: 0 },
      { x: 0.514, y: 0.551, w: 0.456, h: 0.214, radius: 0 },
    ],
  },
  {
    id: "teddy-blue-3",
    name: "Teddy & Bunny Blue",
    badge: "3 Foto • Lucu",
    type: "image",
    baseSrc: "frames/teddy-blue",
    takeCount: 3,
    canvasW: 600,
    canvasH: 1800,
    slots: [
      { x: 0.115, y: 0.042, w: 0.77, h: 0.245, radius: 16 },
      { x: 0.115, y: 0.332, w: 0.77, h: 0.245, radius: 16 },
      { x: 0.115, y: 0.622, w: 0.77, h: 0.245, radius: 16 },
    ],
  },
  {
    id: "retro-blue-4",
    name: "Sweet Birthday Blue",
    badge: "4 Foto • Romantis",
    type: "image",
    baseSrc: "frames/retro-blue",
    takeCount: 4,
    canvasW: 600,
    canvasH: 1800,
    slots: [
      { x: 0.11, y: 0.043, w: 0.78, h: 0.185, radius: 16 },
      { x: 0.11, y: 0.252, w: 0.78, h: 0.185, radius: 16 },
      { x: 0.11, y: 0.461, w: 0.78, h: 0.185, radius: 16 },
      { x: 0.11, y: 0.67, w: 0.78, h: 0.185, radius: 16 },
    ],
  },
  {
    id: "sky-mist-3",
    name: "Sky Mist Minimalist",
    badge: "3 Foto • Clean",
    type: "solid",
    bgColor: "#DCE6F1",
    textColor: "#2C4257",
    takeCount: 3,
    canvasW: 600,
    canvasH: 1650,
    slots: [
      { x: 0.075, y: 0.03, w: 0.85, h: 0.27, radius: 14 },
      { x: 0.075, y: 0.32, w: 0.85, h: 0.27, radius: 14 },
      { x: 0.075, y: 0.61, w: 0.85, h: 0.27, radius: 14 },
    ],
  },
];

const SUPPORTED_EXTS = [
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".PNG",
  ".JPG",
  ".JPEG",
  ".WEBP",
];

// State Utama
const state = {
  selectedFrame: PRESET_FRAMES[0],
  processedOverlay: null,
  photos: [],
  rightOrder: [1, 2, 0], // Urutan acak strip sebelah kanan
  caption: "Happy Birthday, Roro!",
  filter: "none",
  zoom: 1,
  panY: 0,
  facingMode: "user", // 'user' (depan) | 'environment' (belakang HP)
  stream: null,
};

// Elemen DOM
const step1 = document.getElementById("step-1");
const step2 = document.getElementById("step-2");
const step3 = document.getElementById("step-3");
const videoFeed = document.getElementById("video-feed");
const livePreviewCanvas = document.getElementById("live-preview-canvas");
const resultCanvas = document.getElementById("result-canvas");

// --- HELPER: DETEKSI OTOMATIS FORMAT GAMBAR FRAME ---
async function loadImageFlexible(frame) {
  if (frame.src) {
    return await loadImage(frame.src);
  }
  if (frame.resolvedSrc) {
    return await loadImage(frame.resolvedSrc);
  }

  for (const ext of SUPPORTED_EXTS) {
    const candidate = `${frame.baseSrc}${ext}`;
    try {
      const img = await loadImage(candidate);
      frame.resolvedSrc = candidate;
      return img;
    } catch (_) {
      // Coba ekstensi berikutnya
    }
  }
  throw new Error(`Gambar tidak ditemukan untuk: ${frame.baseSrc}`);
}

// --- HELPER: ACAK URUTAN SISI KANAN ---
function generateRandomRightOrder(count) {
  const arr = Array.from({ length: count }, (_, i) => i);
  if (count <= 1) return arr;

  const shuffled = [...arr];
  do {
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
  } while (shuffled.every((val, idx) => val === arr[idx]));

  return shuffled;
}

// --- INISIALISASI GALERI FRAME (STEP 1) ---
async function initFrameGallery() {
  const gallery = document.getElementById("frame-gallery");
  gallery.innerHTML = "";

  for (const frame of PRESET_FRAMES) {
    const card = document.createElement("button");
    const isSelected = state.selectedFrame.id === frame.id;
    card.className = `group text-left p-2.5 rounded-2xl border-2 transition bg-white shadow-sm flex flex-col ${
      isSelected
        ? "border-[#5B7C99] ring-2 ring-[#5B7C99]/20"
        : "border-slate-200/80 hover:border-[#9DB4C8]"
    }`;

    let thumbHTML = "";
    if (frame.type === "image") {
      if (!frame.src && !frame.resolvedSrc) {
        try {
          await loadImageFlexible(frame);
        } catch (_) {}
      }
      const imgUrl = frame.src || frame.resolvedSrc || `${frame.baseSrc}.png`;
      thumbHTML = `
        <div class="w-full aspect-[1/1.6] bg-slate-100 rounded-xl overflow-hidden mb-2.5 flex items-center justify-center">
          <img src="${imgUrl}" alt="${frame.name}" class="w-full h-full object-contain" />
        </div>`;
    } else {
      const boxes = frame.slots
        .map(() => `<div class="w-full flex-1 bg-white/80 rounded-sm"></div>`)
        .join("");
      thumbHTML = `
        <div style="background:${frame.bgColor}" class="w-full aspect-[1/1.6] rounded-xl p-2.5 mb-2.5 flex flex-col gap-1.5">
          ${boxes}
          <div style="color:${frame.textColor}" class="text-[8px] text-center font-serif italic pt-1">Happy Birthday Roro</div>
        </div>`;
    }

    card.innerHTML = `
      ${thumbHTML}
      <div class="mt-auto">
        <span class="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E6EEF5] text-[#4A6B88] mb-1">
          ${frame.badge}
        </span>
        <div class="font-bold text-xs text-slate-800 truncate">${frame.name}</div>
      </div>
    `;

    card.addEventListener("click", () => selectFrame(frame));
    gallery.appendChild(card);
  }

  updateFrameUIState();
  await prepareSelectedFrameOverlay();
}

function updateFrameUIState() {
  const frame = state.selectedFrame;
  const takeCount = frame.takeCount || frame.slots.length;

  document.getElementById("selected-slot-info").textContent = takeCount;
  document.getElementById("upload-max-hint").textContent = takeCount;
  document
    .getElementById("caption-wrapper")
    .classList.toggle("hidden", frame.type === "image");
  document
    .getElementById("btn-shuffle-right")
    .classList.toggle("hidden", !frame.isDoubleStrip);
}

async function selectFrame(frame) {
  state.selectedFrame = frame;
  const takeCount = frame.takeCount || frame.slots.length;
  state.photos = state.photos.slice(0, takeCount);
  state.rightOrder = generateRandomRightOrder(takeCount);

  updateFrameUIState();
  await prepareSelectedFrameOverlay();
  initFrameGallery();
}

// Memuat & melubangi area polos di dalam kotak frame secara presisi
async function prepareSelectedFrameOverlay() {
  const frame = state.selectedFrame;
  if (frame.type !== "image") {
    state.processedOverlay = null;
    return;
  }

  try {
    const img = await loadImageFlexible(frame);
    state.processedOverlay = makeFrameTransparent(img);
  } catch (err) {
    console.warn(
      "File gambar frame belum ditemukan di folder:",
      frame.baseSrc || frame.src,
    );
    state.processedOverlay = null;
  }
}

// Flood Fill dari titik tengah tiap kotak slot agar hanya area polos di dalam bingkai yang transparan
function makeFrameTransparent(img) {
  const frame = state.selectedFrame;
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);

  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const data = imgData.data;

  // Jika file sudah PNG/WEBP transparan asli, langsung pakai
  let hasAlpha = false;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) {
      hasAlpha = true;
      break;
    }
  }
  if (hasAlpha) return c;

  const visited = new Uint8Array(c.width * c.height);

  frame.slots.forEach((slot) => {
    const minX = Math.floor(slot.x * c.width);
    const maxX = Math.ceil((slot.x + slot.w) * c.width);
    const minY = Math.floor(slot.y * c.height);
    const maxY = Math.ceil((slot.y + slot.h) * c.height);

    // Ambil sampel warna dari titik tengah kotak (putih polos di kiri, navy polos di kanan)
    const centerX = Math.floor((minX + maxX) / 2);
    const centerY = Math.floor((minY + maxY) / 2);
    const centerIdx = (centerY * c.width + centerX) * 4;
    const targetR = data[centerIdx];
    const targetG = data[centerIdx + 1];
    const targetB = data[centerIdx + 2];

    const stack = [[centerX, centerY]];
    const tolerance = 32;

    while (stack.length > 0) {
      const [x, y] = stack.pop();
      if (x < minX || x >= maxX || y < minY || y >= maxY) continue;

      const pos = y * c.width + x;
      if (visited[pos]) continue;
      visited[pos] = 1;

      const idx = pos * 4;
      const diff =
        Math.abs(data[idx] - targetR) +
        Math.abs(data[idx + 1] - targetG) +
        Math.abs(data[idx + 2] - targetB);

      if (diff <= tolerance * 3) {
        data[idx + 3] = diff > tolerance * 2 ? 90 : 0;

        stack.push([x + 1, y]);
        stack.push([x - 1, y]);
        stack.push([x, y + 1]);
        stack.push([x, y - 1]);
      }
    }
  });

  ctx.putImageData(imgData, 0, 0);
  return c;
}

// Upload Custom Frame (Mendukung Semua Format Gambar, Double Strip & Single Strip)
document
  .getElementById("input-custom-frame")
  .addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith("image/")) return;

    const layoutMode = document.getElementById("custom-slot-count").value;
    const reader = new FileReader();
    reader.onload = (ev) => {
      let customFrameObj;

      if (layoutMode === "double-3") {
        customFrameObj = {
          id: "custom-upload",
          name: file.name,
          badge: "3x Foto • 6 Slot Acak",
          type: "image",
          isDoubleStrip: true,
          src: ev.target.result,
          takeCount: 3,
          canvasW: 1200,
          canvasH: 1800,
          slots: [
            { x: 0.02, y: 0.101, w: 0.456, h: 0.214, radius: 0 },
            { x: 0.02, y: 0.326, w: 0.456, h: 0.214, radius: 0 },
            { x: 0.02, y: 0.551, w: 0.456, h: 0.214, radius: 0 },
            { x: 0.514, y: 0.101, w: 0.456, h: 0.214, radius: 0 },
            { x: 0.514, y: 0.326, w: 0.456, h: 0.214, radius: 0 },
            { x: 0.514, y: 0.551, w: 0.456, h: 0.214, radius: 0 },
          ],
        };
      } else {
        const slotCount = parseInt(layoutMode, 10);
        const customSlots =
          slotCount === 3
            ? [
                { x: 0.1, y: 0.04, w: 0.8, h: 0.25, radius: 16 },
                { x: 0.1, y: 0.33, w: 0.8, h: 0.25, radius: 16 },
                { x: 0.1, y: 0.62, w: 0.8, h: 0.25, radius: 16 },
              ]
            : [
                { x: 0.1, y: 0.04, w: 0.8, h: 0.185, radius: 16 },
                { x: 0.1, y: 0.25, w: 0.8, h: 0.185, radius: 16 },
                { x: 0.1, y: 0.46, w: 0.8, h: 0.185, radius: 16 },
                { x: 0.1, y: 0.67, w: 0.8, h: 0.185, radius: 16 },
              ];

        customFrameObj = {
          id: "custom-upload",
          name: file.name,
          badge: `${slotCount} Foto • Custom`,
          type: "image",
          src: ev.target.result,
          takeCount: slotCount,
          canvasW: 600,
          canvasH: 1800,
          slots: customSlots,
        };
      }

      document.getElementById("custom-frame-label").textContent =
        `✓ ${file.name.slice(0, 18)}`;
      selectFrame(customFrameObj);
    };
    reader.readAsDataURL(file);
  });

// --- NAVIGASI STEP ---
function goToStep(stepNum) {
  [step1, step2, step3].forEach((el, idx) => {
    el.classList.toggle("hidden", idx + 1 !== stepNum);
  });

  [1, 2, 3].forEach((num) => {
    const badge = document.getElementById(`badge-step-${num}`);
    badge.className =
      num === stepNum
        ? "px-2.5 py-1 rounded-full bg-[#5B7C99] text-white"
        : "px-2.5 py-1 rounded-full bg-slate-200 text-slate-500";
  });

  if (stepNum === 2) {
    startCamera();
    updateCropGuide();
    renderSlotsAndPreview();
  } else {
    stopCamera();
  }

  if (stepNum === 3) {
    renderToCanvas(resultCanvas);
  }
}

document
  .getElementById("btn-to-step-2")
  .addEventListener("click", () => goToStep(2));

// --- STEP 2: KAMERA & PANDUAN BINGKAI ---
async function startCamera() {
  stopCamera();
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 960 },
        facingMode: state.facingMode,
      },
      audio: false,
    });
    videoFeed.srcObject = state.stream;
  } catch (err) {
    switchMode("upload");
  }
}

function stopCamera() {
  if (state.stream) {
    state.stream.getTracks().forEach((t) => t.stop());
    state.stream = null;
  }
}

document.getElementById("btn-switch-cam").addEventListener("click", () => {
  state.facingMode = state.facingMode === "user" ? "environment" : "user";
  const isFront = state.facingMode === "user";
  document.getElementById("toggle-mirror").checked = isFront;
  videoFeed.style.transform = isFront ? "scaleX(-1)" : "scaleX(1)";
  startCamera();
});

function updateCropGuide() {
  const frame = state.selectedFrame;
  const firstSlot = frame.slots[0];
  const slotPixelW = frame.canvasW * firstSlot.w;
  const slotPixelH = frame.canvasH * firstSlot.h;
  const slotAspect = slotPixelW / slotPixelH;

  const guide = document.getElementById("crop-guide-box");
  if (slotAspect >= 1.33) {
    guide.style.width = "88%";
    guide.style.height = "auto";
    guide.style.aspectRatio = `${slotPixelW} / ${slotPixelH}`;
  } else {
    guide.style.height = "86%";
    guide.style.width = "auto";
    guide.style.aspectRatio = `${slotPixelW} / ${slotPixelH}`;
  }
}

function switchMode(mode) {
  const isCam = mode === "camera";
  document.getElementById("camera-view").classList.toggle("hidden", !isCam);
  document.getElementById("camera-controls").classList.toggle("hidden", !isCam);
  document.getElementById("upload-view").classList.toggle("hidden", isCam);

  document.getElementById("tab-camera").className = isCam
    ? "px-3.5 py-1.5 rounded-lg bg-white text-[#4A6B88] shadow-sm"
    : "px-3.5 py-1.5 rounded-lg text-slate-500 hover:text-slate-700";
  document.getElementById("tab-upload").className = !isCam
    ? "px-3.5 py-1.5 rounded-lg bg-white text-[#4A6B88] shadow-sm"
    : "px-3.5 py-1.5 rounded-lg text-slate-500 hover:text-slate-700";
}

document.getElementById("tab-camera").addEventListener("click", () => {
  switchMode("camera");
  startCamera();
});
document
  .getElementById("tab-upload")
  .addEventListener("click", () => switchMode("upload"));

document.getElementById("toggle-mirror").addEventListener("change", (e) => {
  videoFeed.style.transform = e.target.checked ? "scaleX(-1)" : "scaleX(1)";
});

function runCountdownAndCapture() {
  return new Promise((resolve) => {
    const seconds = parseInt(document.getElementById("select-timer").value, 10);
    const overlay = document.getElementById("countdown-overlay");

    if (seconds === 0) {
      takeSnapshot();
      resolve();
      return;
    }

    let count = seconds;
    overlay.textContent = count;
    overlay.classList.remove("hidden");

    const interval = setInterval(() => {
      count--;
      if (count > 0) {
        overlay.textContent = count;
      } else {
        clearInterval(interval);
        overlay.classList.add("hidden");
        takeSnapshot();
        resolve();
      }
    }, 1000);
  });
}

document.getElementById("btn-capture").addEventListener("click", async () => {
  const maxTake =
    state.selectedFrame.takeCount || state.selectedFrame.slots.length;
  if (state.photos.length >= maxTake) {
    alert(
      `Semua ${maxTake} foto sudah terisi! Klik X pada foto jika ingin mengulang.`,
    );
    return;
  }
  await runCountdownAndCapture();
});

document
  .getElementById("btn-auto-session")
  .addEventListener("click", async () => {
    const maxTake =
      state.selectedFrame.takeCount || state.selectedFrame.slots.length;
    while (state.photos.length < maxTake) {
      await runCountdownAndCapture();
      await new Promise((r) => setTimeout(r, 600));
    }
  });

function takeSnapshot() {
  const flash = document.getElementById("flash-overlay");
  flash.classList.add("flash-active");
  setTimeout(() => flash.classList.remove("flash-active"), 200);

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = videoFeed.videoWidth || 800;
  tempCanvas.height = videoFeed.videoHeight || 600;
  const ctx = tempCanvas.getContext("2d");

  if (document.getElementById("toggle-mirror").checked) {
    ctx.translate(tempCanvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(videoFeed, 0, 0, tempCanvas.width, tempCanvas.height);

  state.photos.push(tempCanvas.toDataURL("image/jpeg", 0.92));
  renderSlotsAndPreview();
}

document
  .getElementById("input-gallery-photos")
  .addEventListener("change", (e) => {
    const maxTake =
      state.selectedFrame.takeCount || state.selectedFrame.slots.length;
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      if (state.photos.length >= maxTake) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (state.photos.length < maxTake) {
          state.photos.push(ev.target.result);
          renderSlotsAndPreview();
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  });

function renderSlotsAndPreview() {
  const maxTake =
    state.selectedFrame.takeCount || state.selectedFrame.slots.length;
  const container = document.getElementById("slots-container");
  container.innerHTML = "";
  document.getElementById("slot-counter").textContent =
    `Foto ${state.photos.length} / ${maxTake}`;

  for (let i = 0; i < maxTake; i++) {
    const div = document.createElement("div");
    div.className =
      "relative aspect-[4/3] rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center";

    if (state.photos[i]) {
      div.innerHTML = `
        <img src="${state.photos[i]}" class="w-full h-full object-cover" />
        <button data-idx="${i}" class="btn-del-slot absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 text-white text-[10px] flex items-center justify-center hover:bg-rose-600">✕</button>
      `;
    } else {
      div.innerHTML = `<span class="text-[10px] font-semibold text-slate-400">Pose ${i + 1}</span>`;
    }
    container.appendChild(div);
  }

  document.querySelectorAll(".btn-del-slot").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.photos.splice(parseInt(btn.dataset.idx, 10), 1);
      renderSlotsAndPreview();
    });
  });

  renderToCanvas(livePreviewCanvas);
}

document.getElementById("btn-clear-photos").addEventListener("click", () => {
  const maxTake =
    state.selectedFrame.takeCount || state.selectedFrame.slots.length;
  state.photos = [];
  state.rightOrder = generateRandomRightOrder(maxTake);
  renderSlotsAndPreview();
});

document.getElementById("select-filter").addEventListener("change", (e) => {
  state.filter = e.target.value;
  renderToCanvas(livePreviewCanvas);
});

document.getElementById("input-caption").addEventListener("input", (e) => {
  state.caption = e.target.value;
  renderToCanvas(livePreviewCanvas);
});

document.getElementById("btn-generate").addEventListener("click", () => {
  if (state.photos.length === 0) {
    alert("Ambil atau upload minimal 1 foto dulu ya!");
    return;
  }
  goToStep(3);
});

// --- RENDER PRESISI KE DALAM LUBANG FRAME ---
function getCanvasFilter() {
  switch (state.filter) {
    case "soft-blue":
      return "contrast(1.04) brightness(1.04) saturate(0.92) hue-rotate(6deg)";
    case "vintage":
      return "sepia(0.25) contrast(1.05) brightness(1.02)";
    case "bw":
      return "grayscale(1) contrast(1.12)";
    default:
      return "none";
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function renderToCanvas(targetCanvas) {
  const frame = state.selectedFrame;
  const ctx = targetCanvas.getContext("2d");

  targetCanvas.width = frame.canvasW;
  targetCanvas.height = frame.canvasH;

  // 1. Dasar Background
  ctx.fillStyle = frame.bgColor || "#DCE6F1";
  ctx.fillRect(0, 0, frame.canvasW, frame.canvasH);

  // 2. Gambar Foto ke Masing-Masing Lubang (Slots)
  const loadedPhotos = await Promise.all(state.photos.map(loadImage));
  const takeCount = frame.takeCount || frame.slots.length;
  ctx.filter = getCanvasFilter();

  frame.slots.forEach((slot, slotIdx) => {
    const x = slot.x * frame.canvasW;
    const y = slot.y * frame.canvasH;
    const w = slot.w * frame.canvasW;
    const h = slot.h * frame.canvasH;
    const radius = slot.radius ?? 0;

    // Strip Kiri (0,1,2) pakai urutan asli; Strip Kanan (3,4,5) pakai urutan acak state.rightOrder
    let photoIdx = slotIdx;
    if (frame.isDoubleStrip) {
      if (slotIdx < takeCount) {
        photoIdx = slotIdx;
      } else {
        const rightPos = slotIdx - takeCount;
        photoIdx = state.rightOrder[rightPos] ?? rightPos;
      }
    }

    if (loadedPhotos[photoIdx]) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.clip();
      drawImageSmartCenter(ctx, loadedPhotos[photoIdx], x, y, w, h);
      ctx.restore();
    } else {
      ctx.save();
      ctx.filter = "none";
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fill();
      ctx.fillStyle = "#475569";
      ctx.font = "600 20px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Pose ${photoIdx + 1}`, x + w / 2, y + h / 2);
      ctx.restore();
    }
  });

  ctx.filter = "none";

  // 3. Timpa Overlay Frame di Atas Foto
  if (frame.type === "image" && state.processedOverlay) {
    ctx.drawImage(state.processedOverlay, 0, 0, frame.canvasW, frame.canvasH);
  } else {
    // Footer Ucapan untuk Template Polos (Tanpa Tanggal)
    ctx.fillStyle = frame.textColor || "#2C4257";
    ctx.textAlign = "center";
    ctx.font = 'italic 600 34px "Playfair Display", serif';
    ctx.fillText(
      state.caption || "Happy Birthday, Roro!",
      frame.canvasW / 2,
      frame.canvasH - 65,
    );
  }
}

function drawImageSmartCenter(ctx, img, x, y, w, h) {
  const imgRatio = img.width / img.height;
  const targetRatio = w / h;

  let sWidth = img.width;
  let sHeight = img.height;

  if (imgRatio > targetRatio) {
    sWidth = img.height * targetRatio;
  } else {
    sHeight = img.width / targetRatio;
  }

  sWidth /= state.zoom;
  sHeight /= state.zoom;

  const sx = (img.width - sWidth) / 2;
  let sy = (img.height - sHeight) / 2 + state.panY * img.height;
  sy = Math.max(0, Math.min(img.height - sHeight, sy));

  ctx.drawImage(img, sx, sy, sWidth, sHeight, x - 2, y - 2, w + 4, h + 4);
}

// Slider Fine-Tuning & Tombol Acak Kanan Step 3
document.getElementById("range-zoom").addEventListener("input", (e) => {
  state.zoom = parseFloat(e.target.value);
  renderToCanvas(resultCanvas);
});
document.getElementById("range-pan-y").addEventListener("input", (e) => {
  state.panY = parseFloat(e.target.value);
  renderToCanvas(resultCanvas);
});

document.getElementById("btn-shuffle-right").addEventListener("click", () => {
  const takeCount =
    state.selectedFrame.takeCount || state.selectedFrame.slots.length;
  state.rightOrder = generateRandomRightOrder(takeCount);
  renderToCanvas(resultCanvas);
});

// Download Hasil HD
document.getElementById("btn-download").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = `RoroCam-Birthday-${Date.now()}.png`;
  link.href = resultCanvas.toDataURL("image/png");
  link.click();
});

document
  .getElementById("btn-back-edit")
  .addEventListener("click", () => goToStep(2));

document.getElementById("btn-reset-all").addEventListener("click", () => {
  const takeCount =
    state.selectedFrame.takeCount || state.selectedFrame.slots.length;
  state.photos = [];
  state.zoom = 1;
  state.panY = 0;
  state.rightOrder = generateRandomRightOrder(takeCount);
  goToStep(1);
});

// Jalankan saat halaman dibuka
initFrameGallery();
