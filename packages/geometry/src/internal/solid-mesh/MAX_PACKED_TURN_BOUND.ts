/**
 * Largest vertex bound whose pair `(lo, hi)` and turn of -1, 0 or 1 pack into
 * one safe integer: `(lo * bound + hi) * 3 + 2` stays below `2^53`.
 */
export const MAX_PACKED_TURN_BOUND: number = 54_794_158;
