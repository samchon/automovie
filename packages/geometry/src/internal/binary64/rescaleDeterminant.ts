import { powerOfTwo } from "./binary64Operations/powerOfTwo";

const POW2_512: number = powerOfTwo(512);
const POW2_NEG512: number = powerOfTwo(-512);

/**
 * Rescale a nonzero determinant by `2^exponentShift`, preserving its exact sign
 * and clamping binary64 underflow to `±Number.MIN_VALUE` and overflow to
 * `±Number.MAX_VALUE`.
 */
export function rescaleDeterminant(det: number, exponentShift: number): number {
  if (det === 0) return 0;
  const negative: boolean = det < 0;
  const absDet: number = negative ? -det : det;
  // Total binary64 exponent span from Number.MIN_VALUE (2^-1074) to Number.MAX_VALUE (< 2^1024) is 2098.
  if (exponentShift > 2098) return negative ? -Number.MAX_VALUE : Number.MAX_VALUE;
  if (exponentShift < -2098) return negative ? -Number.MIN_VALUE : Number.MIN_VALUE;
  let scaled: number = absDet;
  let remaining: number = exponentShift;
  // Keep intermediate steps normal and leave any subnormal rounding to the single final factor.
  while (remaining > 1023 && scaled < Infinity) {
    scaled *= POW2_512;
    remaining -= 512;
  }
  while (remaining < -1022 && scaled > 0) {
    scaled *= POW2_NEG512;
    remaining += 512;
  }
  if (remaining !== 0 && scaled > 0 && scaled < Infinity) {
    scaled *= powerOfTwo(remaining);
  }
  const magnitude: number =
    scaled === 0
      ? Number.MIN_VALUE
      : scaled === Infinity
        ? Number.MAX_VALUE
        : scaled;
  return negative ? -magnitude : magnitude;
}
