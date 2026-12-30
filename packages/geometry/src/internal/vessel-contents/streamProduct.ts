import { ceilLog2Binary64 } from "../binary64/binary64Operations/ceilLog2Binary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { scaleByPowerOfTwo } from "../binary64/scaleByPowerOfTwo";

const LEAST: number = powerOfTwo(-450);
const MOST: number = powerOfTwo(450);

/** Multiply by a flight coefficient before restoring the physical units. */
export function streamProduct(value: number, factor: number, shift: number): number {
  if (value === 0 || factor === 0) return 0;
  if (Math.abs(value) >= LEAST && Math.abs(value) <= MOST &&
      Math.abs(factor) >= LEAST && Math.abs(factor) <= MOST && Math.abs(shift) <= 1020)
    return scaleByPowerOfTwo(value * factor, shift);
  const power: number = ceilLog2Binary64(Math.abs(value));
  // Normalize the component before the product, even for a subnormal launch.
  const coefficient: number = ceilLog2Binary64(Math.abs(factor));
  const normalized: number = scaleByPowerOfTwo(value, -power) *
    scaleByPowerOfTwo(factor, -coefficient);
  const exponent: number = power + coefficient + shift;
  // Both normalized magnitudes lie in (1/2, 1]. Outside this interval
  // of exponents even the smallest or largest product rounds out of range.
  if (exponent > 1026) return normalized > 0 ? Infinity : -Infinity;
  if (exponent < -1075) return 0;
  return scaleByPowerOfTwo(normalized, exponent);
}
