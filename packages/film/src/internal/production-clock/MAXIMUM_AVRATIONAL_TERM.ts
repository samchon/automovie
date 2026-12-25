/**
 * The largest signed 32-bit integer term (`2^31 - 1`), used as the fallback
 * bound when the primary rational video-rate bound reduces a numerator or
 * denominator to zero.
 */
export const MAXIMUM_AVRATIONAL_TERM: bigint = 2_147_483_647n;
