import { powerOfTwo } from "./binary64Operations/powerOfTwo";

const POW2_512: number = powerOfTwo(512);
const POW2_NEG512: number = powerOfTwo(-512);
const POW2_NEG1022: number = powerOfTwo(-1022);

/**
 * Find an exact power-of-two exponent shift `shift` such that scaling every
 * nonzero coordinate in `[minNonZero, maxAbs]` by `2^shift` brings all
 * coordinates into `[2^-maxDynamicBits, 2)` without rounding. Returns `null`
 * when the dynamic range exceeds `2^maxDynamicBits` (mixed extreme scales).
 */
export function uniformPredicateShift(
  minNonZero: number,
  maxAbs: number,
  maxDynamicBits: number,
): number | null {
  if (maxAbs === 0 || minNonZero === Infinity || maxAbs === Infinity)
    return null;
  // Lift subnormal maxima into normal range first because powerOfTwo spans [-1022, 1023].
  let probe: number = maxAbs;
  let preShift: number = 0;
  if (probe < POW2_NEG1022) {
    probe *= POW2_512;
    preShift = 512;
  }
  let lo: number = -1022;
  let hi: number = 1023;
  while (lo < hi) {
    const mid: number = (lo + hi + 1) >> 1;
    if (probe >= powerOfTwo(mid)) lo = mid;
    else hi = mid - 1;
  }
  const shift: number = preShift - lo;
  const scaledMin: number = scaleByPowerOfTwo(minNonZero, shift);
  if (scaledMin < powerOfTwo(-maxDynamicBits)) return null;
  return shift;
}

/** Multiply `value` by `2^shift` exactly (splitting shifts beyond `±1020`). */
export function scaleByPowerOfTwo(value: number, shift: number): number {
  if (value === 0 || shift === 0) return value;
  if (shift > 1020) return value * POW2_512 * powerOfTwo(shift - 512);
  if (shift < -1020) return value * POW2_NEG512 * powerOfTwo(shift + 512);
  return value * powerOfTwo(shift);
}

/**
 * Rescale a nonzero determinant by `2^exponentShift`, preserving its exact sign
 * and clamping binary64 underflow to `±Number.MIN_VALUE` and overflow to
 * `±Number.MAX_VALUE`.
 */
export function rescaleDeterminant(det: number, exponentShift: number): number {
  if (det === 0) return 0;
  const negative: boolean = det < 0;
  const absDet: number = negative ? -det : det;
  if (exponentShift > 1023) return negative ? -Number.MAX_VALUE : Number.MAX_VALUE;
  if (exponentShift < -1074) return negative ? -Number.MIN_VALUE : Number.MIN_VALUE;
  let scaled: number = absDet;
  if (exponentShift > 512) {
    scaled = scaled * POW2_512 * powerOfTwo(exponentShift - 512);
  } else if (exponentShift < -512) {
    scaled = scaled * POW2_NEG512 * powerOfTwo(exponentShift + 512);
  } else {
    scaled = scaled * powerOfTwo(exponentShift);
  }
  const magnitude: number =
    scaled === 0
      ? Number.MIN_VALUE
      : scaled === Infinity
        ? Number.MAX_VALUE
        : scaled;
  return negative ? -magnitude : magnitude;
}
