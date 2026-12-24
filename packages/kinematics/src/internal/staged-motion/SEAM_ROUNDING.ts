/**
 * Part of a value by which its left and right side may differ where nothing changes.
 *
 * Sixty links in a row that each round by four units in the last place differ by 5e-14 of
 * the greatest length. This leaves a factor of 10^4. It is no tolerance of a motion: it
 * holds for places up to 10^5 m and counts for lengths below 1 m as for 1 m.
 */
export const SEAM_ROUNDING: number = 1 / 1073741824;
