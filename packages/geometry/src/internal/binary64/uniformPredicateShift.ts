import { powerOfTwo } from "./binary64Operations/powerOfTwo";
import { scaleByPowerOfTwo } from "./scaleByPowerOfTwo";

const POW2_512: number = powerOfTwo(512);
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
