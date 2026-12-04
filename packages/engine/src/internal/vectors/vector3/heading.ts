import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Measure a direction's heading over the ground: its turn about +Y from +Z,
 * right-handed, so +X is 90.
 *
 * Port of three.js `Spherical.setFromCartesianCoords`'s theta, in degrees
 * (MIT, `src/math/Spherical.js`).
 *
 * @param a The direction, Y up; its height and length change nothing.
 * @returns Degrees in (-180, 180]; 0 for a vertical direction.
 */
export function heading(a: IAutoMovieVector3): number {
  return (Math.atan2(a.x, a.z) * 180) / Math.PI;
}
