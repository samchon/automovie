/**
 * How far the length of a stored unit normal may miss one.
 *
 * Rounding to binary32 moves each component by at most 2^-25, which moves the length
 * by less than sqrt(3) 2^-25 < 2^-24. The other half is for the division before it.
 */
export const UNIT_NORMAL_MISS: number = 1 / (1 << 23);
