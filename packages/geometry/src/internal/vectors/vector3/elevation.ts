import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Measure a direction's elevation above the ground plane in degrees.
 *
 * Y is up and length is ignored. The result lies in [-90, 90], positive upward,
 * and is 0 for a zero vector.
 *
 * Complement of three.js `Spherical.setFromCartesianCoords` phi (MIT,
 * `src/math/Spherical.js`).
 */
export function elevation(a: IAutoMovieVector3): number {
  return (Math.atan2(a.y, Math.hypot(a.x, a.z)) * 180) / Math.PI;
}
