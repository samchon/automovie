import { ceilLog2Binary64 } from "../binary64/binary64Operations/ceilLog2Binary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

// The product of the two orientation tests of a tetrahedron has degree
// six. Leave a significand of headroom per length for differences of
// adjacent coordinates, then two bits for sums of three products.
const BITS: number = Math.floor(1022 / 6) - 53 - 2;
const LOW: number = powerOfTwo(-BITS);
const HIGH: number = powerOfTwo(BITS);

/**
 * Scale a separation and all its supports in the same binary units.
 *
 * @reference [LAPACK](https://netlib.org/lapack/explore-html/d6/de0/dnrm2_8f90_source.html)
 *   for scaling before multiplying lengths outside the safe exponent range.
 */
export function separationScale(size: number): number {
  if (size === 0 || (size >= LOW && size <= HIGH)) return 1;
  return powerOfTwo(Math.max(-1022, Math.min(1023, -ceilLog2Binary64(size))));
}
