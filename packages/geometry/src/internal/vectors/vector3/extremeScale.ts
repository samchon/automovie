import { powBinary64 } from "../../binary64/binary64Operations";

const HIGH_SCALE: number = powBinary64(2, 511);
const LOW_SCALE: number = powBinary64(2, -511);

/**
 * Return the magnitude that needs a scaled norm, or zero.
 *
 * Returns `largest` when it is positive and outside [2^-511, 2^511], where a
 * squared component could underflow or overflow, and 0 otherwise.
 */
export function extremeScale(largest: number): number {
  return largest > 0 && (largest < LOW_SCALE || largest > HIGH_SCALE)
    ? largest
    : 0;
}
