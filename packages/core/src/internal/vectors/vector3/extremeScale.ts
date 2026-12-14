import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * Return the magnitude that needs a scaled norm, or zero.
 *
 * Returns `largest` when it is positive and outside [2^-511, 2^511], where a
 * squared component could underflow or overflow, and 0 otherwise.
 */
export function extremeScale(largest: number): number {
  return largest > 0 && (largest < powBinary64(2, -511) || largest > powBinary64(2, 511))
    ? largest
    : 0;
}
