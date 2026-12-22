import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * IEC 61966-2-1 transfer of a linear value in `[0, 1]` to one byte.
 *
 * Uses the exact 255 byte-midpoint linear thresholds tabulated once at module
 * load with an 8-step binary search, matching `Math.round(255 * srgb(linear))`
 * without per-pixel `pow()`.
 */
export function encodeHumanSrgb(linear: number): number {
  if (linear <= 0) return 0;
  if (linear >= SRGB_THRESHOLDS[254]!) return 255;
  let lo: number = 0;
  let hi: number = 254;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (linear >= SRGB_THRESHOLDS[mid]!) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

const SRGB_THRESHOLDS: Float64Array = Float64Array.from(
  { length: 255 },
  (_: unknown, b: number): number => {
    const s: number = (b + 0.5) / 255;
    return s <= 0.04045
      ? s / 12.92
      : AutoMovieGeometryMath.pow((s + 0.055) / 1.055, 2.4);
  },
);
