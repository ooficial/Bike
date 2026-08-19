/* =========================================================
   VOLTA RIDE — CONFIG
   No backend. Everything runs in the visitor's browser.
   ========================================================= */
const CONFIG = {
  REDIRECT_URL: "https://slglitz.blogspot.com",
  REDIRECT_DELAY_SECONDS: 7,
};

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "volta_ride_number";

function getSavedNumber() {
  try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
}
function saveNumber(num) {
  try { localStorage.setItem(STORAGE_KEY, num); } catch (e) { /* ignore */ }
}
function generateNumber() {
  const n = Math.floor(Math.random() * 1000000);
  return String(n).padStart(6, "0");
}

/* ---------- Odometer animation ---------- */
function animateOdometer(numberStr, onDone) {
  const digits = document.querySelectorAll("#odometer .odo-digit");
  const targets = numberStr.split("");
  let finished = 0;
  digits.forEach((el, i) => {
    const target = parseInt(targets[i], 10);
    let current = 0;
    const totalTicks = 10 + i * 3;
    let ticks = 0;
    const interval = setInterval(() => {
      current = (current + 1) % 10;
      el.textContent = current;
      ticks++;
      if (ticks >= totalTicks && current === target) {
        clearInterval(interval);
        el.textContent = target;
        finished++;
        if (finished === digits.length && onDone) onDone();
      } else if (ticks >= totalTicks + 10) {
        clearInterval(interval);
        el.textContent = target;
        finished++;
        if (finished === digits.length && onDone) onDone();
      }
    }, 40 + i * 4);
  });
}

/* ---------- Downloadable card (bike photo + big number), 9:16 ---------- */
async function buildCardImage(numberStr) {
  const canvas = $("card-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height; // 1080 x 1920

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#0A0A0A");
  grad.addColorStop(1, "#161010");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  try {
    const img = $("hero-bike-img"); // already loaded (embedded as base64)
    drawImageCover(ctx, img, 0, 0, W, H * 0.56);
    const fade = ctx.createLinearGradient(0, H * 0.36, 0, H * 0.58);
    fade.addColorStop(0, "rgba(10,10,10,0)");
    fade.addColorStop(1, "rgba(10,10,10,1)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, H * 0.36, W, H * 0.22);
  } catch (e) {
    console.warn("Bike image draw failed for card:", e);
  }

  // brand
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 46px 'Unbounded', sans-serif";
  ctx.textBaseline = "top";
  ctx.fillText("VOLTA·RIDE", 60, 60);
  ctx.fillStyle = "#FF6A00";
  ctx.font = "700 30px 'Manrope', sans-serif";
  ctx.fillText("Sri Lanka Launch", 60, 118);

  // label
  ctx.fillStyle = "#E31E24";
  ctx.font = "700 32px 'Manrope', sans-serif";
  ctx.fillText("YOUR NUMBER", 60, H * 0.62);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = "600 28px 'Noto Sans Tamil', sans-serif";
  ctx.fillText("உங்கள் எண்", 60, H * 0.62 + 42);

  // big number
  ctx.fillStyle = "#FFC400";
  ctx.font = "800 150px 'Space Mono', monospace";
  ctx.textBaseline = "alphabetic";
  const spaced = numberStr.split("").join(" ");
  ctx.fillText(spaced, 56, H * 0.62 + 205);

  // footer
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 34px 'Manrope', sans-serif";
  ctx.fillText("10 free e-bikes to win", 60, H - 170);
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.font = "500 28px 'Noto Sans Tamil', sans-serif";
  ctx.fillText("10 இலவச மின் வாகனங்கள்", 60, H - 120);

  ctx.fillStyle = "#FFC400";
  ctx.font = "700 26px 'Manrope', sans-serif";
  ctx.fillText("Share with at least 3 friends", 60, H - 68);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = "500 24px 'Noto Sans Tamil', sans-serif";
  ctx.fillText("குறைந்தது 3 நண்பர்களுக்கு பகிருங்கள்", 60, H - 32);

  return canvas;
}

function drawImageCover(ctx, img, x, y, w, h) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let sx, sy, sw, sh;
  if (imgRatio > boxRatio) {
    sh = img.naturalHeight; sw = sh * boxRatio; sy = 0; sx = (img.naturalWidth - sw) / 2;
  } else {
    sw = img.naturalWidth; sh = sw / boxRatio; sx = 0; sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function downloadCard(canvas, numberStr) {
  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = `volta-ride-${numberStr}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ---------- Main flow ---------- */
function startRedirectCountdown() {
  let secondsLeft = CONFIG.REDIRECT_DELAY_SECONDS;
  const note = $("redirect-note");
  const tick = () => {
    note.innerHTML =
      `<strong>${secondsLeft}s</strong> — redirecting…<br>` +
      `<span class="ta">${secondsLeft} நொடியில் திருப்பி விடப்படுவீர்கள்…</span>`;
    if (secondsLeft <= 0) {
      window.location.href = CONFIG.REDIRECT_URL;
      return;
    }
    secondsLeft--;
    setTimeout(tick, 1000);
  };
  tick();
}

async function handleGenerate() {
  const btn = $("generate-btn");
  btn.disabled = true;

  const number = getSavedNumber() || generateNumber();
  saveNumber(number);

  $("pre-state").classList.add("hidden");
  $("post-state").classList.remove("hidden");

  animateOdometer(number, async () => {
    // Auto-download the card only — no WhatsApp popup
    try {
      const canvas = await buildCardImage(number);
      downloadCard(canvas, number);
    } catch (e) {
      console.warn("Card build/download failed:", e);
    }

    startRedirectCountdown();
  });
}

function init() {
  $("generate-btn").addEventListener("click", handleGenerate);
}

document.addEventListener("DOMContentLoaded", init);
