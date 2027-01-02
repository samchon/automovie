import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPicture,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";

import type { IHumanEyeGlobe } from "./IHumanEyeGlobe";
import { encodeHumanSrgb } from "./encodeHumanSrgb";
import type { resolveHumanEye } from "./resolveHumanEye";

type IEyeLook = ReturnType<typeof resolveHumanEye>;

interface IBakedIris {
  /** Stable asset id derived from eye look, sclera albedo, globe ratios and edge. */
  readonly id: string;

  /** Image edge in pixels. */
  readonly edge: number;

  /** sRGB RGB pixel buffer (`3 * edge * edge` bytes). */
  readonly pixels: Uint8Array;

  /** Base64-encoded PNG ready for `IAutoMovieImage.data`. */
  readonly png: string;
}

const DEFAULT_EDGE: number = 128;
const MIN_EDGE: number = 32;
const MAX_EDGE: number = 128;
const GLOBE_FRONT: number = 0.45;
const LUT_SIZE: number = 256;
const PUPIL_ALBEDO: number = 0.001;
const MAX_CACHE: number = 64;
const CACHE: Map<string, IBakedIris> = new Map();

/**
 * Synthesize a compact, deterministic closed-form iris and sclera texture
 * matching `unwrapHumanGlobe` UVs, cached by `(look, sclera, globe, edge)`.
 *
 * Uses a precomputed 256-entry angular fiber LUT, smooth radial collarette and
 * limbal darkening, and closed-form sclera warmth/redness tint — zero capillary
 * random-walk tree simulation.
 *
 * @param look Resolved eye palette, pattern parameters and seed.
 * @param sclera Linear RGB base albedo of the prepared eye material.
 * @param globe Eyeball dimensions in millimetres.
 * @param requestedEdge Optional target edge, clamped to `[32, 128]` (default `128`).
 */
export function bakeHumanIris(
  look: IEyeLook,
  sclera: readonly [number, number, number],
  globe: Pick<IHumanEyeGlobe.IDimensions, "limbusRadius" | "pupilRadius" | "radial">,
  requestedEdge: number = DEFAULT_EDGE,
): IBakedIris {
  const edge: number = clampEdge(requestedEdge);
  const key: string = JSON.stringify([
    edge,
    look,
    sclera,
    globe.radial,
    globe.limbusRadius,
    globe.pupilRadius,
  ]);
  const cached: IBakedIris | undefined = CACHE.get(key);
  if (cached !== undefined) return cached;

  const { palette, pattern, seed }: IEyeLook = look;
  const equator: number = globe.radial / globe.limbusRadius;
  const scale: number = equator / (GLOBE_FRONT * edge);
  const pupil: number = globe.pupilRadius / globe.limbusRadius;
  const aa: number = scale > 1e-4 ? scale : 1e-4;
  const irisMax: number = 1 + aa;
  const irisMax2: number = irisMax * irisMax;
  const outerMax: number = 1.15 * equator;
  const outerMax2: number = outerMax * outerMax;
  const invOuterSpan: number = 1 / Math.max(1e-6, outerMax - equator);
  const invCanthalSpan: number = 1 / Math.max(1e-6, equator - CANTHAL_START);

  // Precompute deterministic angular fiber variation once per eye.
  const fiberLut: Float32Array = buildFiberLut(seed, pattern.fibers);
  const s0: number = sclera[0];
  const s1: number = sclera[1];
  const s2: number = sclera[2];
  // Warm sclera white with closed-form vascular tint scaled by redness and vessels.
  const vascularStrength: number = Math.min(
    0.22,
    0.025 * pattern.redness * Math.min(2, pattern.vessels / 52),
  );
  const sw0: number = s0;
  const sw1: number = s1 * 0.985;
  const sw2: number = s2 * 0.96;
  const sb0: number = encodeHumanSrgb(s0);
  const sb1: number = encodeHumanSrgb(s1);
  const sb2: number = encodeHumanSrgb(s2);

  const stroma: readonly [number, number, number] = palette.stroma;
  const collarette: readonly [number, number, number] = palette.collarette;
  const pixels: Uint8Array = new Uint8Array(3 * edge * edge);
  const half: number = edge / 2;
  const invTwoPi: number = 1 / (2 * Math.PI);

  for (let y: number = 0, p: number = 0; y < edge; ++y) {
    const iy: number = (y + 0.5 - half) * scale;
    const iy2: number = iy * iy;
    const upperLid: number = 1 - UPPER_LID_SHADOW * smoothstep(UPPER_LID_START, UPPER_LID_END, iy);
    const lowerLid: number = 1 - LOWER_LID_SHADOW * smoothstep(LOWER_LID_START, LOWER_LID_END, iy);
    const lidShade: number = upperLid * lowerLid;

    for (let x: number = 0; x < edge; ++x, p += 3) {
      const ix: number = (x + 0.5 - half) * scale;
      const r2: number = ix * ix + iy2;

      if (r2 >= outerMax2) {
        pixels[p] = sb0;
        pixels[p + 1] = sb1;
        pixels[p + 2] = sb2;
        continue;
      }

      const r: number = Math.sqrt(r2);
      // Closed-form sclera colour outside iris, reused for anti-aliased limbus blend.
      const shown: number = r <= equator ? 1 : 1 - smoothUnit((r - equator) * invOuterSpan);
      const limbalSclera: number = r >= LIMBAL_END
        ? 1
        : 1 - LIMBAL_SHADOW * (1 - smoothUnit((r - 1) * INV_LIMBAL_SPAN));
      const canthal: number = r <= CANTHAL_START
        ? 1
        : r >= equator
          ? 1 - CANTHAL_SHADOW
          : 1 - CANTHAL_SHADOW * smoothUnit((r - CANTHAL_START) * invCanthalSpan);
      const horizontalBias: number = r > 1e-6 ? Math.abs(ix / r) : 0;
      const blush: number = vascularStrength * smoothstep(1.08, equator, r) * (0.4 + 0.6 * horizontalBias);
      const shade: number = limbalSclera * lidShade * canthal;
      const w0: number = s0 + (sw0 * shade * (1 + 0.15 * blush) - s0) * shown;
      const w1: number = s1 + (sw1 * shade * (1 - blush) - s1) * shown;
      const w2: number = s2 + (sw2 * shade * (1 - 1.2 * blush) - s2) * shown;

      if (r2 >= irisMax2) {
        pixels[p] = encodeHumanSrgb(w0);
        pixels[p + 1] = encodeHumanSrgb(w1);
        pixels[p + 2] = encodeHumanSrgb(w2);
        continue;
      }

      // Closed-form radial iris + collarette + limbal darkening + dark pupil.
      const angle: number = AutoMovieGeometryMath.atan2(iy, ix) + Math.PI;
      const lutPos: number = (angle * invTwoPi) * LUT_SIZE;
      const idx0: number = Math.floor(lutPos) & (LUT_SIZE - 1);
      const idx1: number = (idx0 + 1) & (LUT_SIZE - 1);
      const frac: number = lutPos - Math.floor(lutPos);
      const fiberBase: number = fiberLut[idx0]! + frac * (fiberLut[idx1]! - fiberLut[idx0]!);
      const fiber: number = (fiberBase - 0.5) * pattern.contrast;
      const ringWave: number = 0.5 + 0.5 * AutoMovieGeometryMath.sin(r * 28 + fiberBase * 4);
      const inner: number = pattern.ring * (1 - smoothstep(pupil + 0.08, pupil + 0.42, r));
      const outerDark: number = smoothstep(1 - pattern.limbalWidth, 1, r) * pattern.limbalDarkness;
      const rawGain: number = 1 + fiber * 1.9 + (ringWave - 0.5) * 0.08;
      const gain: number = (rawGain > 0.12 ? rawGain : 0.12) * (1 - outerDark);
      const black: number = 1 - smoothstep(pupil - aa, pupil + aa, r);

      const ir0: number = mix(clamp01((stroma[0] + (collarette[0] - stroma[0]) * inner) * gain), PUPIL_ALBEDO, black);
      const ir1: number = mix(clamp01((stroma[1] + (collarette[1] - stroma[1]) * inner) * gain), PUPIL_ALBEDO, black);
      const ir2: number = mix(clamp01((stroma[2] + (collarette[2] - stroma[2]) * inner) * gain), PUPIL_ALBEDO, black);
      const cover: number = 1 - smoothstep(1 - aa, 1 + aa, r);

      pixels[p] = encodeHumanSrgb(mix(w0, ir0, cover));
      pixels[p + 1] = encodeHumanSrgb(mix(w1, ir1, cover));
      pixels[p + 2] = encodeHumanSrgb(mix(w2, ir2, cover));
    }
  }

  const png: string = AutoMovieGeometryPicture.encodeAutoMoviePng({
    width: edge,
    height: edge,
    channels: 3,
    pixels,
  });
  const id: string = `human.iris.${AutoMovieGeometryRandom.deriveSeed("iris", key)}`;
  const baked: IBakedIris = { id, edge, pixels, png };
  if (CACHE.size >= MAX_CACHE) {
    const oldest: string | undefined = CACHE.keys().next().value;
    if (oldest !== undefined) CACHE.delete(oldest);
  }
  CACHE.set(key, baked);
  return baked;
}

function buildFiberLut(seed: number, fibers: number): Float32Array {
  const out: Float32Array = new Float32Array(LUT_SIZE);
  const count: number = Math.max(8, Math.min(256, Math.round(fibers * 0.5)));
  const knots: Float32Array = new Float32Array(count);
  let state: number = ((seed ^ 0x9e3779b9) >>> 0) || 1;
  for (let i: number = 0; i < count; ++i) {
    state = (state + 0x6d2b79f5) >>> 0;
    let t: number = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    knots[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  for (let i: number = 0; i < LUT_SIZE; ++i) {
    const pos: number = (i * count) / LUT_SIZE;
    const a: number = Math.floor(pos) % count;
    const b: number = (a + 1) % count;
    const f: number = pos - Math.floor(pos);
    const s: number = f * f * (3 - 2 * f);
    out[i] = knots[a]! + s * (knots[b]! - knots[a]!);
  }
  return out;
}

function clampEdge(value: number): number {
  if (!(value >= MIN_EDGE)) return MIN_EDGE;
  if (value >= MAX_EDGE) return MAX_EDGE;
  let power: number = MIN_EDGE;
  while (power < value && power < MAX_EDGE) power *= 2;
  return power;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothUnit(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const span: number = edge1 - edge0;
  return smoothUnit((x - edge0) / (span > 1e-7 ? span : 1e-7));
}

const LIMBAL_SHADOW: number = 0.22;
const LIMBAL_END: number = 1.12;
const INV_LIMBAL_SPAN: number = 1 / (LIMBAL_END - 1);
const UPPER_LID_SHADOW: number = 0.38;
const UPPER_LID_START: number = 0.15;
const UPPER_LID_END: number = 1.1;
const LOWER_LID_SHADOW: number = 0.1;
const LOWER_LID_START: number = -0.4;
const LOWER_LID_END: number = -1.2;
const CANTHAL_SHADOW: number = 0.14;
const CANTHAL_START: number = 1.25;
