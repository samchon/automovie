/**
 * A rate as shares of the motion of B against A.
 *
 * Two shares of its speed along the directions of the plane of touch, metres a second each, then
 * three of its turn about both directions and about the normal, radians a second each.
 */
export type SurfaceDriftRow = readonly [number, number, number, number, number];
