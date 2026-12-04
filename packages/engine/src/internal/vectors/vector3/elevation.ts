import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Measure a direction's elevation above the ground plane.
 *
 * Complement of three.js `Spherical.setFromCartesianCoords`'s phi, in
 * degrees (MIT, `src/math/Spherical.js`).
 *
 * @param a The direction, Y up; its length changes nothing.
 * @returns Degrees in [-90, 90], positive upward; 0 for a zero vector.
 */
export function elevation(a: IAutoMovieVector3): number {
  return (Math.atan2(a.y, Math.hypot(a.x, a.z)) * 180) / Math.PI;
}
