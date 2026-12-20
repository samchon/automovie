import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Measure a direction's heading in degrees about +Y from +Z.
 *
 * Right-handed, so +X is 90. Height and length are ignored. The result lies in
 * (-180, 180] and is 0 for a vertical direction.
 *
 * Port of three.js `Spherical.setFromCartesianCoords` theta (MIT,
 * `src/math/Spherical.js`).
 */
export function heading(a: IAutoMovieVector3): number {
  return (Math.atan2(a.x, a.z) * 180) / Math.PI;
}
