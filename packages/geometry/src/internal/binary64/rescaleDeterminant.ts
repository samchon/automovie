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
