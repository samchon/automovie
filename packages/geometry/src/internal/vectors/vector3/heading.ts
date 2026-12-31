import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../../binary64/binary64Operations/atan2Binary64";

/**
 * Measure a direction's heading in degrees about +Y from +Z.
 *
 * Right-handed, so +X is 90. Height and length are ignored. The result lies in
 * (-180, 180] and is 0 for a vertical direction.
 *
 * Port of three.js `Spherical.setFromCartesianCoords` theta (MIT,
 * `src/math/Spherical.js`).
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the azimuth of its
 * spherical coordinates
 */
export function heading(a: Pick<IAutoMovieVector3, "x" | "z">): number {
  return (atan2Binary64(a.x + 0, a.z) * 180) / Math.PI;
}
