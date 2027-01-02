import { decodeHumanSrgb } from "./decodeHumanSrgb";

/**
 * IEC 61966-2-1 transfer of a linear value in `[0, 1]` to one byte.
 *
 * Uses a 4096-bucket index over the exact 255 byte-midpoint linear thresholds
 * tabulated once at module load, narrowing each lookup to 0-1 comparisons for
 * almost all linear values while remaining bit-identical to the full binary
 * search across all IEEE 754 binary64 inputs.
 */
export function encodeHumanSrgb(linear: number): number {
  if (linear <= 0) return 0;
  if (linear >= SRGB_THRESHOLDS[254]!) return 255;
  const bucket: number = (linear * BUCKETS) | 0;
  let lo: number = SRGB_LO[bucket]!;
  let hi: number = SRGB_HI[bucket]!;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (linear >= SRGB_THRESHOLDS[mid]!) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

const BUCKETS: number = 4096;

const SRGB_THRESHOLDS: Float64Array = Float64Array.from(
  { length: 255 },
  (_: unknown, b: number): number => decodeHumanSrgb((b + 0.5) / 255),
);

const SRGB_LO: Uint8Array = new Uint8Array(BUCKETS);
const SRGB_HI: Uint8Array = new Uint8Array(BUCKETS);

for (let bucket: number = 0; bucket < BUCKETS; ++bucket) {
  const start: number = bucket / BUCKETS;
  const end: number = (bucket + 1) / BUCKETS;
  let lo: number = 0;
  while (lo < 254 && SRGB_THRESHOLDS[lo]! < start) ++lo;
  let hi: number = lo;
  while (hi < 254 && SRGB_THRESHOLDS[hi]! < end) ++hi;
  SRGB_LO[bucket] = lo;
  SRGB_HI[bucket] = hi;
}
