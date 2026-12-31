/**
 * Radians within which two directions in the plane of touch are one.
 *
 * Neighbouring parts state their common border with the same corners, so rounding parts its
 * directions by far less, unless the border is under a millionth of the way from the origin of its frame.
 */
export const SURFACE_DRIFT_ANGLE: number = 1e-6;
