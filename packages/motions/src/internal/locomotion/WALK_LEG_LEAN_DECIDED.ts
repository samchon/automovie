/**
 * How far apart, radians, two swings' magnitudes read by `x - 2 pi round(x / 2
 * pi)` must lie for that reading to decide which of their exact wraps
 * (`atan2(sin x, cos x)`) is nearer zero: each reading of an angle within three
 * half turns (the middle's atan2 plus the half's acos) is within a few rounding
 * units, about 1e-15, of the exact wrap, far under this.
 */
export const WALK_LEG_LEAN_DECIDED: number = 1e-9;
