/**
 * Greatest distance of the length of a recorded quaternion from 1. A file rounds its numbers:
 * four of them to four decimals, each with an error of 0.00005, change the length by at most
 * this much, and 16-bit integers by a third of it.
 */
export const UNIT_TOLERANCE: number = 1e-4;
