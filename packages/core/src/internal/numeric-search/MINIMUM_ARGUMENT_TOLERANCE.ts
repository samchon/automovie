/**
 * The relative argument tolerance below which rounding hides curvature.
 *
 * The square root of the binary64 epsilon (Brent 1973).
 */
export const MINIMUM_ARGUMENT_TOLERANCE: number = Math.sqrt(Number.EPSILON);
