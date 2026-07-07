import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Upload,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  FileImage,
  ZoomIn,
  ZoomOut,
  Download,
  X,
  Info,
  AlertTriangle,
  Star,
  Camera,
  Heart,
} from "lucide-react";

type Screen = "splash" | "home" | "analyzing" | "result";

interface Detection {
  label: string;
  confidence: number;
  severity: "normal" | "mild" | "moderate" | "severe";
  description: string;
  bbox?: { x: number; y: number; w: number; h: number };
}

interface AnalysisResult {
  image_url: string;
  detections: Detection[];
  summary: string;
  recommendation: string;
  analysis_id: string;
  timestamp: string;
}

const SEVERITY_CONFIG = {
  normal:   { color: "#4dc5a8", bg: "#edfaf6", label: "Normal",  text: "#1e6e5a" },
  mild:     { color: "#f5a623", bg: "#fff8ec", label: "Ringan",  text: "#7a4f00" },
  moderate: { color: "#f07b3a", bg: "#fff3eb", label: "Sedang",  text: "#7a3200" },
  severe:   { color: "#e05c6e", bg: "#fff0f2", label: "Parah",   text: "#7a1220" },
};

/* ── Warna unik per kelas ──────────────────────────────── */
const CLASS_PALETTE = [
  "#f5a623", // amber
  "#e05c6e", // rose
  "#3b9eda", // sky blue
  "#4dc5a8", // teal
  "#a855f7", // violet
  "#10b981", // emerald
  "#f43f5e", // pink-red
  "#0ea5e9", // cyan
  "#f97316", // orange
  "#8b5cf6", // purple
  "#14b8a6", // teal-2
  "#ec4899", // pink
  "#22c55e", // green
  "#eab308", // yellow
  "#6366f1", // indigo
  "#ef4444", // red
];

/** Buat map label → warna berdasarkan urutan kemunculan (index-based)
 *  Dijamin tidak ada dua kelas yang mendapat warna sama dalam satu hasil analisis. */
function buildClassColorMap(detections: Detection[]): Record<string, string> {
  const map: Record<string, string> = {};
  let idx = 0;
  for (const d of detections) {
    if (!(d.label in map)) {
      map[d.label] = CLASS_PALETTE[idx % CLASS_PALETTE.length];
      idx++;
    }
  }
  return map;
}

/* ──────────────────────────────────────────────────────── */
/* SPLASH                                                   */
/* ──────────────────────────────────────────────────────── */
function SplashScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center gap-0"
      style={{ background: "linear-gradient(160deg, #eaf6ff 0%, #f0faf6 50%, #fdf5ff 100%)" }}
    >
      {/* soft blobs */}
      <div
        className="absolute top-20 left-20 w-64 h-64 rounded-full opacity-30 blur-3xl pointer-events-none"
        style={{ background: "#b3dff5" }}
      />
      <div
        className="absolute bottom-24 right-16 w-56 h-56 rounded-full opacity-25 blur-3xl pointer-events-none"
        style={{ background: "#b8eede" }}
      />

      <div className="relative flex flex-col items-center gap-5">
        {/* logo circle */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 180, damping: 16 }}
          className="w-24 h-24 rounded-3xl flex items-center justify-center shadow-lg"
          style={{ background: "linear-gradient(135deg, #3b9eda, #4dc5a8)" }}
        >
          <ToothIcon size={48} color="#fff" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.55 }}
          className="text-center"
        >
          <h1
            className="text-4xl font-bold"
            style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
          >
            Dental<span style={{ color: "#3b9eda" }}>Check</span>
          </h1>
          <p
            className="text-sm mt-1"
            style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4" }}
          >
            Deteksi Kelainan Gigi Cerdas
          </p>
        </motion.div>

        {/* dots loader */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="flex gap-1.5 mt-2"
        >
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-2 h-2 rounded-full"
              style={{ background: "#3b9eda" }}
              animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </motion.div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────── */
/* HOME                                                     */
/* ──────────────────────────────────────────────────────── */
function HomeScreen({ onAnalyze }: { onAnalyze: (file: File) => void }) {
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith("image/")) return;
    setFile(f);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "linear-gradient(160deg, #eaf6ff 0%, #f5f8fb 60%, #f0faf6 100%)" }}
    >
      {/* nav */}
      <nav className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm"
            style={{ background: "linear-gradient(135deg, #3b9eda, #4dc5a8)" }}
          >
            <ToothIcon size={20} color="#fff" />
          </div>
          <span
            className="text-lg font-bold"
            style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
          >
            Dental<span style={{ color: "#3b9eda" }}>Check</span>
          </span>
        </div>
        <div
          className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
          style={{ background: "#eaf6ff", color: "#3b9eda", fontFamily: "Inter, sans-serif" }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          Sistem Aktif
        </div>
      </nav>

      <main className="flex-1 max-w-3xl mx-auto w-full px-6 py-8 flex flex-col gap-8">
        {/* hero */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <h1
            className="text-3xl font-bold leading-snug"
            style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
          >
            Periksa Kesehatan Gigi Anda
            <br />
            <span style={{ color: "#3b9eda" }}>Kapan Saja, Di Mana Saja</span>
          </h1>
          <p
            className="mt-2 text-sm max-w-md mx-auto"
            style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4", lineHeight: "1.7" }}
          >
            Unggah foto atau X-ray gigi, dan biarkan AI kami menganalisis kondisi kesehatan gigi Anda dalam hitungan detik.
          </p>
        </motion.div>

        {/* upload card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.5 }}
          className="rounded-3xl shadow-sm overflow-hidden"
          style={{ background: "#fff", border: "1.5px solid rgba(59,158,218,0.14)" }}
        >
          {!preview ? (
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
              onClick={() => inputRef.current?.click()}
              className="cursor-pointer flex flex-col items-center justify-center gap-4 py-16 px-6 transition-all duration-200 rounded-3xl"
              style={{
                background: dragOver
                  ? "linear-gradient(135deg, #eaf6ff, #edfaf6)"
                  : "transparent",
              }}
            >
              <motion.div
                animate={dragOver ? { scale: 1.08 } : { scale: 1 }}
                className="w-20 h-20 rounded-2xl flex flex-col items-center justify-center gap-1"
                style={{ background: dragOver ? "#3b9eda" : "#eaf6ff" }}
              >
                <Camera className="w-8 h-8" style={{ color: dragOver ? "#fff" : "#3b9eda" }} />
              </motion.div>
              <div className="text-center">
                <p
                  className="font-semibold"
                  style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d", fontSize: "16px" }}
                >
                  Seret foto gigi ke sini
                </p>
                <p
                  className="text-sm mt-1"
                  style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4" }}
                >
                  atau <span style={{ color: "#3b9eda", fontWeight: 600 }}>klik untuk memilih file</span>
                </p>
                <p
                  className="text-xs mt-2"
                  style={{ fontFamily: "Inter, sans-serif", color: "#b0bec5" }}
                >
                  Mendukung JPG, PNG · Maksimal 10 MB
                </p>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
            </div>
          ) : (
            <div>
              <div className="relative">
                <img
                  src={preview}
                  alt="Preview gigi"
                  className="w-full max-h-72 object-contain"
                  style={{ background: "#f5f8fb" }}
                />
                <button
                  onClick={() => { setPreview(null); setFile(null); }}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center shadow transition-opacity hover:opacity-80"
                  style={{ background: "rgba(30,45,61,0.7)" }}
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
              <div
                className="p-4 flex items-center justify-between"
                style={{ borderTop: "1px solid rgba(59,158,218,0.12)" }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: "#eaf6ff" }}
                  >
                    <FileImage className="w-4 h-4" style={{ color: "#3b9eda" }} />
                  </div>
                  <div>
                    <p
                      className="text-sm font-semibold"
                      style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
                    >
                      {file?.name}
                    </p>
                    <p
                      className="text-xs"
                      style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4" }}
                    >
                      {file ? (file.size / 1024).toFixed(1) + " KB" : ""}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setPreview(null); setFile(null); }}
                    className="px-3 py-2 rounded-xl text-sm transition-colors hover:bg-slate-50"
                    style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4", border: "1px solid #e2eaf0" }}
                  >
                    Ganti
                  </button>
                  <button
                    onClick={() => file && onAnalyze(file)}
                    className="px-5 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 shadow-sm transition-all hover:shadow-md hover:brightness-105"
                    style={{
                      background: "linear-gradient(135deg, #3b9eda, #4dc5a8)",
                      color: "#fff",
                      fontFamily: "Nunito, sans-serif",
                    }}
                  >
                    Analisis Gigi
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* feature cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="grid grid-cols-3 gap-4"
        >
          {[
            { icon: Star, color: "#f5a623", bg: "#fff8ec", title: "Akurat & Cepat", desc: "Hasil analisis dalam hitungan detik" },
            { icon: Heart, color: "#e05c6e", bg: "#fff0f2", title: "Mudah Digunakan", desc: "Cukup foto, sisanya biarkan AI kami" },
            { icon: CheckCircle2, color: "#4dc5a8", bg: "#edfaf6", title: "Laporan Lengkap", desc: "Deteksi, tingkat keparahan & saran" },
          ].map((c) => (
            <div
              key={c.title}
              className="rounded-2xl p-4 flex flex-col gap-2"
              style={{ background: "#fff", border: "1.5px solid rgba(59,158,218,0.10)" }}
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: c.bg }}
              >
                <c.icon className="w-4.5 h-4.5" style={{ color: c.color }} />
              </div>
              <p
                className="font-bold text-sm"
                style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
              >
                {c.title}
              </p>
              <p
                className="text-xs leading-relaxed"
                style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4" }}
              >
                {c.desc}
              </p>
            </div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}

/* ──────────────────────────────────────────────────────── */
/* ANALYZING                                               */
/* ──────────────────────────────────────────────────────── */
function AnalyzingScreen({ imageUrl }: { imageUrl: string }) {
  const steps = [
    "Memuat gambar...",
    "Pra-pemrosesan citra...",
    "Menjalankan model AI...",
    "Mengidentifikasi kelainan...",
    "Menyusun laporan...",
  ];
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => { if (p >= 100) { clearInterval(interval); return 100; } return p + 1.5; });
    }, 40);
    const stepInterval = setInterval(() => {
      setCurrentStep((s) => Math.min(s + 1, steps.length - 1));
    }, 750);
    return () => { clearInterval(interval); clearInterval(stepInterval); };
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6"
      style={{ background: "linear-gradient(160deg, #eaf6ff 0%, #f5f8fb 60%, #f0faf6 100%)" }}
    >
      <div className="w-full max-w-sm">
        {/* image with scan animation */}
        <div
          className="relative rounded-3xl overflow-hidden mb-8 shadow-sm"
          style={{ border: "1.5px solid rgba(59,158,218,0.15)", background: "#fff" }}
        >
          <img
            src={imageUrl}
            alt="Gambar dianalisis"
            className="w-full h-52 object-contain"
            style={{ background: "#f5f8fb" }}
          />
          {/* scan line */}
          <motion.div
            className="absolute left-4 right-4 h-0.5 rounded-full"
            style={{ background: "linear-gradient(90deg, transparent, #3b9eda, #4dc5a8, transparent)" }}
            animate={{ top: ["12%", "88%", "12%"] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          />
          {/* corner marks */}
          {["top-2.5 left-2.5", "top-2.5 right-2.5", "bottom-2.5 left-2.5", "bottom-2.5 right-2.5"].map((pos, i) => (
            <div
              key={i}
              className={`absolute w-4 h-4 ${pos}`}
              style={{
                borderTop: i < 2 ? "2px solid #3b9eda" : undefined,
                borderBottom: i >= 2 ? "2px solid #3b9eda" : undefined,
                borderLeft: i % 2 === 0 ? "2px solid #3b9eda" : undefined,
                borderRight: i % 2 === 1 ? "2px solid #3b9eda" : undefined,
                borderRadius: i === 0 ? "4px 0 0 0" : i === 1 ? "0 4px 0 0" : i === 2 ? "0 0 0 4px" : "0 0 4px 0",
              }}
            />
          ))}
          {/* label */}
          <div
            className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-center gap-2 py-1.5 rounded-xl"
            style={{ background: "rgba(59,158,218,0.9)", backdropFilter: "blur(4px)" }}
          >
            <motion.div
              className="w-1.5 h-1.5 rounded-full bg-white"
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 0.9, repeat: Infinity }}
            />
            <span
              className="text-xs font-semibold text-white"
              style={{ fontFamily: "Nunito, sans-serif" }}
            >
              Sedang menganalisis...
            </span>
          </div>
        </div>

        {/* progress section */}
        <div
          className="rounded-3xl p-5 shadow-sm"
          style={{ background: "#fff", border: "1.5px solid rgba(59,158,218,0.12)" }}
        >
          <div className="flex justify-between items-center mb-3">
            <span
              className="font-bold text-sm"
              style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
            >
              Menganalisis Gambar
            </span>
            <span
              className="text-sm font-semibold"
              style={{ fontFamily: "Inter, sans-serif", color: "#3b9eda" }}
            >
              {Math.floor(progress)}%
            </span>
          </div>

          {/* bar */}
          <div
            className="h-2 rounded-full mb-4 overflow-hidden"
            style={{ background: "#eaf6ff" }}
          >
            <motion.div
              className="h-full rounded-full"
              style={{
                background: "linear-gradient(90deg, #3b9eda, #4dc5a8)",
                width: `${progress}%`,
                transition: "width 0.1s",
              }}
            />
          </div>

          {/* steps */}
          <div className="space-y-2.5">
            {steps.map((step, i) => (
              <motion.div
                key={step}
                initial={{ opacity: 0 }}
                animate={{ opacity: i <= currentStep ? 1 : 0.35 }}
                className="flex items-center gap-2.5"
              >
                {i < currentStep ? (
                  <CheckCircle2
                    className="w-4 h-4 flex-shrink-0"
                    style={{ color: "#4dc5a8" }}
                  />
                ) : i === currentStep ? (
                  <motion.div
                    className="w-4 h-4 rounded-full border-2 flex-shrink-0"
                    style={{ borderColor: "#3b9eda" }}
                    animate={{ scale: [1, 1.25, 1] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                  />
                ) : (
                  <div
                    className="w-4 h-4 rounded-full border-2 flex-shrink-0"
                    style={{ borderColor: "#d0dde8" }}
                  />
                )}
                <span
                  className="text-sm"
                  style={{
                    fontFamily: "Inter, sans-serif",
                    color: i <= currentStep ? "#1e2d3d" : "#b0bec5",
                  }}
                >
                  {step}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────── */
/* RESULT                                                   */
/* ──────────────────────────────────────────────────────── */
function ResultScreen({
  result,
  originalImage,
  onReset,
}: {
  result: AnalysisResult;
  originalImage: string;
  onReset: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState<Detection | null>(
    result.detections.length > 0 ? result.detections[0] : null
  );
  const [viewMode, setViewMode] = useState<"yolo" | "interactive">("interactive");

  // Warna per kelas — index-based, dijamin tidak ada yang sama
  const classColorMap = buildClassColorMap(result.detections);
  const getClassColor = (label: string) => classColorMap[label] || "#3b9eda";

  const overallSev = result.detections.reduce((worst, d) => {
    const order = ["normal", "mild", "moderate", "severe"];
    return order.indexOf(d.severity) > order.indexOf(worst) ? d.severity : worst;
  }, "normal" as Detection["severity"]);

  const cfg = SEVERITY_CONFIG[overallSev];

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "#f5f8fb" }}
    >
      {/* nav */}
      <nav
        className="px-6 py-4 flex items-center justify-between"
        style={{ background: "#fff", borderBottom: "1px solid rgba(59,158,218,0.10)" }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #3b9eda, #4dc5a8)" }}
          >
            <ToothIcon size={20} color="#fff" />
          </div>
          <span
            className="text-lg font-bold"
            style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
          >
            Dental<span style={{ color: "#3b9eda" }}>Check</span>
          </span>
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all hover:shadow-sm"
          style={{
            background: "#eaf6ff",
            color: "#3b9eda",
            fontFamily: "Nunito, sans-serif",
          }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Periksa Lagi
        </button>
      </nav>

      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-6">
        {/* header row */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-6 flex-wrap gap-3"
        >
          <div>
            <h1
              className="text-2xl font-bold"
              style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
            >
              Hasil Pemeriksaan Gigi
            </h1>
            <p
              className="text-sm mt-0.5"
              style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4" }}
            >
              {result.timestamp} · ID: {result.analysis_id}
            </p>
          </div>
        </motion.div>

        {/* Stat Cards Row */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6"
        >
          {/* Card 1: Total Detections */}
          <div
            className="p-4 rounded-3xl flex items-center gap-4 shadow-sm"
            style={{ background: "#fff", border: "1.5px solid rgba(59,158,218,0.12)" }}
          >
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: "rgba(59, 158, 218, 0.1)" }}
            >
              <ToothIcon size={22} color="#3b9eda" />
            </div>
            <div>
              <p
                style={{ fontFamily: "Inter, sans-serif", fontSize: "11px", color: "#7a90a4", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.05em", margin: 0 }}
              >
                Jumlah Deteksi
              </p>
              <p
                style={{ fontFamily: "Nunito, sans-serif", fontSize: "18px", fontWeight: 800, color: "#1e2d3d", margin: 0 }}
              >
                {result.detections.length} Temuan
              </p>
            </div>
          </div>

          {/* Card 2: Average Confidence */}
          <div
            className="p-4 rounded-3xl flex items-center gap-4 shadow-sm"
            style={{ background: "#fff", border: "1.5px solid rgba(59,158,218,0.12)" }}
          >
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: "rgba(77, 197, 168, 0.1)" }}
            >
              <CheckCircle2 size={22} color="#4dc5a8" />
            </div>
            <div>
              <p
                style={{ fontFamily: "Inter, sans-serif", fontSize: "11px", color: "#7a90a4", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.05em", margin: 0 }}
              >
                Rata-rata Keyakinan
              </p>
              <p
                style={{ fontFamily: "Nunito, sans-serif", fontSize: "18px", fontWeight: 800, color: "#1e2d3d", margin: 0 }}
              >
                {result.detections.length > 0
                  ? (
                      (result.detections.reduce((sum, d) => sum + d.confidence, 0) /
                        result.detections.length) *
                      100
                    ).toFixed(1) + "%"
                  : "0%"}
              </p>
            </div>
          </div>

          {/* Card 3: Severity status */}
          <div
            className="p-4 rounded-3xl flex items-center gap-4 shadow-sm"
            style={{ background: "#fff", border: "1.5px solid rgba(59,158,218,0.12)" }}
          >
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: cfg.bg }}
            >
              <AlertTriangle size={22} color={cfg.color} />
            </div>
            <div>
              <p
                style={{ fontFamily: "Inter, sans-serif", fontSize: "11px", color: "#7a90a4", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.05em", margin: 0 }}
              >
                Tingkat Keparahan
              </p>
              <p
                style={{ fontFamily: "Nunito, sans-serif", fontSize: "18px", fontWeight: 800, color: cfg.text, margin: 0 }}
              >
                {overallSev === "normal" ? "Normal" : `Kondisi ${cfg.label}`}
              </p>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* left: image */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="lg:col-span-3"
          >
            <div
              className="rounded-3xl overflow-hidden shadow-sm"
              style={{ background: "#fff", border: "1.5px solid rgba(59,158,218,0.12)" }}
            >
              {/* toolbar */}
              <div
                className="flex items-center justify-between px-4 py-3"
                style={{ borderBottom: "1px solid rgba(59,158,218,0.10)" }}
              >
                <div className="flex bg-[#eef2f6] p-0.5 rounded-xl text-[11px] font-bold">
                  <button
                    onClick={() => setViewMode("yolo")}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      viewMode === "yolo"
                        ? "bg-white text-[#3b9eda] shadow-sm"
                        : "text-[#7a90a4] hover:text-[#3b9eda]"
                    }`}
                  >
                    Anotasi YOLO
                  </button>
                  <button
                    onClick={() => setViewMode("interactive")}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      viewMode === "interactive"
                        ? "bg-white text-[#3b9eda] shadow-sm"
                        : "text-[#7a90a4] hover:text-[#3b9eda]"
                    }`}
                  >
                    Interaktif
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-slate-50"
                    style={{ color: "#7a90a4" }}
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span
                    className="text-xs w-10 text-center"
                    style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4" }}
                  >
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-slate-50"
                    style={{ color: "#7a90a4" }}
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <div className="w-px h-4 mx-1" style={{ background: "#e2eaf0" }} />
                  <a
                    href={viewMode === "yolo" ? result.image_url : originalImage}
                    download={viewMode === "yolo" ? "dental-check-yolo.jpg" : "dental-check-original.jpg"}
                    target="_blank"
                    rel="noreferrer"
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-slate-50"
                    style={{ color: "#7a90a4" }}
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* image */}
              <div className="overflow-auto" style={{ maxHeight: "400px", background: "#f5f8fb" }}>
                <div
                  className="relative inline-block min-w-full"
                  style={{ transform: `scale(${zoom})`, transformOrigin: "top left", transition: "transform 0.2s" }}
                >
                  {viewMode === "yolo" ? (
                    <img src={result.image_url} alt="Scan gigi Anotasi YOLO" className="block w-full" />
                  ) : (
                    <>
                      {/* Gambar asli — tanpa anotasi OpenCV dari backend */}
                      <img src={originalImage} alt="Scan gigi Asli" className="block w-full" />

                      {/* Overlay bbox bergaya seperti referensi */}
                      {result.detections.map((d, i) => {
                        if (!d.bbox) return null;
                        const color = getClassColor(d.label);
                        const isActive = selected === d;
                        return (
                          <div
                            key={i}
                            onClick={() => setSelected(d === selected ? null : d)}
                            className="absolute cursor-pointer"
                            style={{
                              left: `${d.bbox.x}%`,
                              top: `${d.bbox.y}%`,
                              width: `${d.bbox.w}%`,
                              height: `${d.bbox.h}%`,
                            }}
                          >
                            {/* Border rounded dengan shadow */}
                            <div
                              style={{
                                position: "absolute",
                                inset: 0,
                                borderRadius: "10px",
                                border: `2.5px solid ${color}`,
                                background: isActive ? color + "28" : color + "15",
                                boxShadow: `0 0 0 1px ${color}55, inset 0 0 0 1px ${color}22`,
                                transition: "all 0.18s ease",
                              }}
                            />

                            {/* Label pill di pojok kiri atas */}
                            <div
                              style={{
                                position: "absolute",
                                top: "-1px",
                                left: "-1px",
                                transform: "translateY(-100%)",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                                background: color,
                                color: "#fff",
                                padding: "2px 8px 2px 6px",
                                borderRadius: "6px 6px 6px 0px",
                                fontFamily: "Nunito, sans-serif",
                                fontSize: "11px",
                                fontWeight: 700,
                                whiteSpace: "nowrap",
                                letterSpacing: "0.01em",
                                boxShadow: `0 2px 8px ${color}55`,
                              }}
                            >
                              {/* Dot indikator */}
                              <span
                                style={{
                                  display: "inline-block",
                                  width: "6px",
                                  height: "6px",
                                  borderRadius: "50%",
                                  background: "rgba(255,255,255,0.85)",
                                  flexShrink: 0,
                                }}
                              />
                              {d.label}
                            </div>

                            {/* Confidence bar tipis di bagian bawah dalam box */}
                            <div
                              style={{
                                position: "absolute",
                                bottom: "5px",
                                left: "6px",
                                right: "6px",
                                height: "3px",
                                borderRadius: "999px",
                                background: "rgba(255,255,255,0.25)",
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  height: "100%",
                                  width: `${d.confidence * 100}%`,
                                  borderRadius: "999px",
                                  background: "#fff",
                                  opacity: 0.9,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              </div>

              {/* ── Legenda warna kelas ── */}
              <div style={{ borderTop: "1px solid rgba(59,158,218,0.10)", padding: "10px 16px" }}>
                <p
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontSize: "10px",
                    fontWeight: 600,
                    color: "#b0bec5",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    marginBottom: "8px",
                  }}
                >
                  Legenda Warna
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {result.detections
                    .filter((d, idx, arr) => arr.findIndex((x) => x.label === d.label) === idx)
                    .map((d) => {
                      const col = getClassColor(d.label);
                      return (
                        <div
                          key={d.label}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "4px 10px 4px 7px",
                            borderRadius: "999px",
                            background: col + "18",
                            border: `1.5px solid ${col}66`,
                          }}
                        >
                          <span
                            style={{
                              display: "inline-block",
                              width: "10px",
                              height: "10px",
                              borderRadius: "3px",
                              background: col,
                              flexShrink: 0,
                              boxShadow: `0 0 0 1.5px ${col}44`,
                            }}
                          />
                          <span
                            style={{
                              fontFamily: "Nunito, sans-serif",
                              fontSize: "11px",
                              fontWeight: 700,
                              color: col,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {d.label}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* summary */}
              <div
                className="px-5 py-4"
                style={{
                  borderTop: "1px solid rgba(59,158,218,0.10)",
                  background: "linear-gradient(90deg, #f5fafd, #fbfdfc)",
                }}
              >
                <div className="flex gap-2.5">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: "rgba(59, 158, 218, 0.08)" }}
                  >
                    <Info className="w-3.5 h-3.5" style={{ color: "#3b9eda" }} />
                  </div>
                  <div>
                    <p
                      className="text-xs font-bold mb-0.5"
                      style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d", margin: 0 }}
                    >
                      Kesimpulan Analisis
                    </p>
                    <p
                      className="text-xs leading-relaxed"
                      style={{ fontFamily: "Inter, sans-serif", color: "#607283", margin: 0 }}
                    >
                      {result.summary}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* right: detections + detail */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="lg:col-span-2 flex flex-col gap-4"
          >
            {/* detections list */}
            <div
              className="rounded-3xl overflow-hidden shadow-sm"
              style={{ background: "#fff", border: "1.5px solid rgba(59,158,218,0.12)" }}
            >
              <div
                className="px-4 py-3"
                style={{ borderBottom: "1px solid rgba(59,158,218,0.10)" }}
              >
                <span
                  className="text-xs font-semibold"
                  style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4", textTransform: "uppercase", letterSpacing: "0.08em" }}
                >
                  Temuan ({result.detections.length})
                </span>
              </div>
              <div className="relative">
              <div
                className="overflow-y-auto"
                style={{ maxHeight: "300px", scrollbarWidth: "thin", scrollbarColor: "#c8dff0 transparent" }}
              >
                {result.detections.length === 0 ? (
                  <div className="py-12 px-4 text-center flex flex-col items-center justify-center gap-3">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center animate-pulse"
                      style={{ background: "#edfaf6" }}
                    >
                      <CheckCircle2 className="w-6 h-6" style={{ color: "#4dc5a8" }} />
                    </div>
                    <div>
                      <p
                        className="font-bold text-sm"
                        style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d", margin: "0 0 4px 0" }}
                      >
                        Tidak Ada Temuan
                      </p>
                      <p
                        className="text-xs max-w-[220px] mx-auto"
                        style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4", margin: 0, lineHeight: 1.5 }}
                      >
                        Gigi Anda tampak sehat! Tetap jaga kebersihan mulut Anda.
                      </p>
                    </div>
                  </div>
                ) : (
                  result.detections.map((d, i) => {
                    const c    = SEVERITY_CONFIG[d.severity];
                    const cls  = getClassColor(d.label);
                    const isActive = selected === d;
                    return (
                      <motion.button
                        key={i}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 + i * 0.06 }}
                        onClick={() => setSelected(d === selected ? null : d)}
                        className="w-full text-left px-4 py-3 transition-colors"
                        style={{
                          background: isActive ? cls + "14" : "transparent",
                          borderLeft: isActive ? `3px solid ${cls}` : "3px solid transparent",
                          borderBottom: i < result.detections.length - 1 ? "1px solid rgba(59,158,218,0.08)" : "none",
                        }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {/* Dot warna per kelas */}
                            <div
                              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                              style={{ background: cls, boxShadow: `0 0 0 2px ${cls}30` }}
                            />
                            <span
                              className="text-sm font-bold"
                              style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
                            >
                              {d.label}
                            </span>
                          </div>
                          {/* Badge severity tetap untuk konteks medis */}
                          <span
                            className="text-xs px-2 py-0.5 rounded-full font-semibold"
                            style={{
                              background: c.bg,
                              color: c.text,
                              fontFamily: "Inter, sans-serif",
                            }}
                          >
                            {c.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 pl-4">
                          <div
                            className="flex-1 h-1.5 rounded-full overflow-hidden"
                            style={{ background: "#eef2f6" }}
                          >
                            {/* Bar confidence pakai warna kelas */}
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${d.confidence * 100}%`, background: cls }}
                            />
                          </div>
                          <span
                            className="text-xs flex-shrink-0"
                            style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4" }}
                          >
                            {(d.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      </motion.button>
                    );
                  })
                )}
              </div>
              {/* fade hint — hanya muncul saat ada lebih dari 3 item */}
              {result.detections.length > 3 && (
                <div
                  className="absolute bottom-0 left-0 right-0 h-10 pointer-events-none rounded-b-3xl"
                  style={{ background: "linear-gradient(to bottom, transparent, rgba(255,255,255,0.95))" }}
                />
              )}
              </div>
            </div>

            {/* detail card */}
            <AnimatePresence mode="wait">
              {selected && (
                <motion.div
                  key={selected.label}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="rounded-3xl p-4 shadow-sm"
                  style={{
                    background: "#fff",
                    border: `1.5px solid ${SEVERITY_CONFIG[selected.severity].color}35`,
                  }}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Info
                      className="w-4 h-4"
                      style={{ color: SEVERITY_CONFIG[selected.severity].color }}
                    />
                    <span
                      className="font-bold text-sm"
                      style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
                    >
                      {selected.label}
                    </span>
                  </div>
                  <p
                    className="text-xs leading-relaxed mb-3"
                    style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4" }}
                  >
                    {selected.description}
                  </p>
                  <div
                    className="flex items-center justify-between text-xs px-3 py-2 rounded-xl"
                    style={{ background: SEVERITY_CONFIG[selected.severity].bg }}
                  >
                    <span style={{ fontFamily: "Inter, sans-serif", color: SEVERITY_CONFIG[selected.severity].text }}>
                      Tingkat keyakinan
                    </span>
                    <span
                      className="font-bold"
                      style={{ color: SEVERITY_CONFIG[selected.severity].color }}
                    >
                      {(selected.confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* recommendation */}
            <div
              className="rounded-3xl p-4 shadow-sm"
              style={{
                background: "#fff",
                border: "1.5px solid rgba(59,158,218,0.12)",
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4" style={{ color: "#f5a623" }} />
                <span
                  className="text-sm font-bold"
                  style={{ fontFamily: "Nunito, sans-serif", color: "#1e2d3d" }}
                >
                  Saran &amp; Rekomendasi
                </span>
              </div>
              <p
                className="text-xs leading-relaxed"
                style={{ fontFamily: "Inter, sans-serif", color: "#7a90a4" }}
              >
                {result.recommendation}
              </p>
              <div
                className="mt-3 pt-3 flex items-start gap-2"
                style={{ borderTop: "1px solid rgba(59,158,218,0.08)" }}
              >
                <Info className="w-3 h-3 mt-0.5 flex-shrink-0" style={{ color: "#b0bec5" }} />
                <p
                  className="text-xs"
                  style={{ fontFamily: "Inter, sans-serif", color: "#b0bec5", lineHeight: "1.6" }}
                >
                  Hasil ini bersifat indikatif. Konsultasikan dengan dokter gigi untuk diagnosis resmi.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

/* ──────────────────────────────────────────────────────── */
/* TOOTH SVG                                               */
/* ──────────────────────────────────────────────────────── */
function ToothIcon({ size = 24, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M9 3C7.5 3 6 4 5.5 5.5C4.5 8 5 10.5 5.5 12.5C6 14.5 6 16 6 18C6 19.5 6.8 21 8 21C9.2 21 9.5 19.5 10 18C10.5 16.5 11.5 15 12 15C12.5 15 13.5 16.5 14 18C14.5 19.5 14.8 21 16 21C17.2 21 18 19.5 18 18C18 16 18 14.5 18.5 12.5C19 10.5 19.5 8 18.5 5.5C18 4 16.5 3 15 3C13.8 3 12.8 3.8 12 3.8C11.2 3.8 10.2 3 9 3Z"
        fill={color}
      />
    </svg>
  );
}

/* ──────────────────────────────────────────────────────── */
/* API CALL                                                 */
/* ──────────────────────────────────────────────────────── */

/**
 * Base URL backend FastAPI.
 * WAJIB di-set lewat environment variable VITE_API_URL saat build/deploy,
 * contoh (di Vercel → Project Settings → Environment Variables):
 *   VITE_API_URL = https://web-production-c5c7d.up.railway.app
 *
 * Kalau tidak di-set, fallback ke "" (path relatif) — hanya akan berhasil
 * kalau frontend & backend memang di-serve dari origin yang sama (mis. lewat
 * reverse proxy / rewrite di vercel.json).
 */
const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

/** Dapatkan dimensi asli gambar dari File */
function getImageDimensions(file: File): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve({ w: img.naturalWidth, h: img.naturalHeight }); URL.revokeObjectURL(url); };
    img.onerror = () => { resolve({ w: 640, h: 640 }); URL.revokeObjectURL(url); };
    img.src = url;
  });
}

/** Konversi confidence ke tingkat keparahan */
function confidenceToSeverity(conf: number): Detection["severity"] {
  if (conf >= 0.85) return "severe";
  if (conf >= 0.65) return "moderate";
  if (conf >= 0.45) return "mild";
  return "normal";
}

/** Buat deskripsi singkat berdasarkan nama kelas */
function buildDescription(className: string, conf: number): string {
  const pct = (conf * 100).toFixed(1);
  return `Terdeteksi "${className}" dengan keyakinan ${pct}%. Segera konsultasikan dengan dokter gigi untuk evaluasi lebih lanjut.`;
}

async function analyzeImage(file: File): Promise<AnalysisResult> {
  const formData = new FormData();
  // Backend FastAPI menggunakan field name "file"
  formData.append("file", file);

  try {
    if (!API_BASE_URL) {
      console.warn(
        "[analyzeImage] VITE_API_URL belum di-set. " +
        "Tambahkan environment variable VITE_API_URL yang menunjuk ke backend Railway kamu, lalu redeploy."
      );
    }

    const res = await fetch(`${API_BASE_URL}/predict`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new Error(`Backend error: ${res.status}`);

    const data = await res.json();
    // data = { total_detections, detections:[{class, confidence, bbox:[x1,y1,x2,y2]}], image_url }

    // Dapatkan dimensi gambar asli untuk konversi bbox ke persen
    const { w: imgW, h: imgH } = await getImageDimensions(file);

    const detections: Detection[] = (data.detections ?? []).map(
      (d: { class: string; confidence: number; bbox: number[] }) => {
        const [x1, y1, x2, y2] = d.bbox ?? [0, 0, 0, 0];
        const conf = d.confidence / 100; // backend kirim 0–100, frontend pakai 0–1
        return {
          label: d.class,
          confidence: conf,
          severity: confidenceToSeverity(conf),
          description: buildDescription(d.class, conf),
          bbox: {
            x: (x1 / imgW) * 100,
            y: (y1 / imgH) * 100,
            w: ((x2 - x1) / imgW) * 100,
            h: ((y2 - y1) / imgH) * 100,
          },
        };
      }
    );

    const labels = detections.map((d) => d.label).join(", ");
    const summary =
      detections.length > 0
        ? `Ditemukan ${detections.length} kondisi: ${labels}.`
        : "Tidak ditemukan kelainan signifikan pada gambar ini.";

    const hasSevere = detections.some((d) => d.severity === "severe" || d.severity === "moderate");
    const recommendation = hasSevere
      ? "Segera kunjungi dokter gigi untuk penanganan lebih lanjut. Jangan tunda pengobatan."
      : "Lanjutkan perawatan rutin. Sikat gigi 2×sehari, flossing, dan kontrol 6 bulan sekali.";

    return {
      // Gunakan URL gambar hasil anotasi dari backend; fallback ke preview lokal
      image_url: data.image_url ?? URL.createObjectURL(file),
      analysis_id: "DC-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      timestamp: new Date().toLocaleString("id-ID"),
      summary,
      recommendation,
      detections,
    };
  } catch (err) {
    console.warn("[analyzeImage] Backend tidak tersedia, menggunakan demo data.", err);
    // ── Fallback: demo data ─────────────────────────────────────────────────
    await new Promise((r) => setTimeout(r, 2000));
    return {
      image_url: URL.createObjectURL(file),
      analysis_id: "DEMO-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      timestamp: new Date().toLocaleString("id-ID"),
      summary:
        "⚠️ Mode Demo — Backend tidak terhubung. Cek VITE_API_URL & pastikan backend berjalan.\n" +
        "Ditemukan indikasi karies pada gigi molar kedua kanan bawah dan karang gigi tipis.",
      recommendation:
        "Pastikan VITE_API_URL di Vercel menunjuk ke backend Railway kamu (tanpa trailing slash), " +
        "lalu redeploy frontend. Pastikan juga backend FastAPI mengizinkan CORS dari domain Vercel kamu.",
      detections: [
        {
          label: "Karies Gigi (Demo)",
          confidence: 0.93,
          severity: "moderate",
          description: "DEMO — Backend tidak terhubung. Ini adalah data contoh.",
          bbox: { x: 42, y: 38, w: 18, h: 22 },
        },
        {
          label: "Karang Gigi (Demo)",
          confidence: 0.85,
          severity: "mild",
          description: "DEMO — Backend tidak terhubung. Ini adalah data contoh.",
          bbox: { x: 28, y: 62, w: 22, h: 14 },
        },
      ],
    };
  }
}

/* ──────────────────────────────────────────────────────── */
/* ROOT                                                     */
/* ──────────────────────────────────────────────────────── */
export default function App() {
  const [screen, setScreen] = useState<Screen>("splash");
  const [imageUrl, setImageUrl] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleAnalyze = async (file: File) => {
    setImageUrl(URL.createObjectURL(file));
    setScreen("analyzing");
    const res = await analyzeImage(file);
    setResult(res);
    setScreen("result");
  };

  return (
    <div className="size-full">
      <AnimatePresence mode="wait">
        {screen === "splash" && (
          <motion.div key="splash" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
            <SplashScreen onDone={() => setScreen("home")} />
          </motion.div>
        )}
        {screen === "home" && (
          <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            <HomeScreen onAnalyze={handleAnalyze} />
          </motion.div>
        )}
        {screen === "analyzing" && (
          <motion.div key="analyzing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            <AnalyzingScreen imageUrl={imageUrl} />
          </motion.div>
        )}
        {screen === "result" && result && (
          <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            <ResultScreen result={result} originalImage={imageUrl} onReset={() => { setResult(null); setImageUrl(""); setScreen("home"); }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}