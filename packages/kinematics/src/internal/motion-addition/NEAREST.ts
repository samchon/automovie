/**
 * Seconds within which two knots are one.
 *
 * A day has 86,400 seconds, and 64-bit numbers of that size lie 1.5e-11 apart, so a second
 * that was computed in two ways differs by less than this.
 */
export const NEAREST: number = 1e-9;
