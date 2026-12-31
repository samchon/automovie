/**
 * Relative room for the rounding of a height over a plane, of its direction and of the share at which it is 0.
 *
 * Each takes fewer than 16 roundings, and their sum counts fewer than four times.
 */
export const SURFACE_CURVATURE_ROOM: number = 64 * Number.EPSILON;
