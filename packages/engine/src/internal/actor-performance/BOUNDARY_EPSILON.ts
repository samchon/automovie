/**
 * Boundary-pin width in seconds, greater than the 1e-9 envelope comparison
 * tolerance. Composite interpolation can still ramp over this one-microsecond
 * interval; the constant proves no visual threshold.
 */
export const BOUNDARY_EPSILON: number = 1e-6 as const;
