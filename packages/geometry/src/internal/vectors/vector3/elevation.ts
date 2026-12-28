import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

/**
 * Measure a direction's elevation above the ground plane in degrees.
 *
 * Y is up and length is ignored. The result lies in [-90, 90], positive upward,
 * and is 0 for a zero vector.
 *
 * Complement of three.js `Spherical.setFromCartesianCoords` phi (MIT,
 * `src/math/Spherical.js`).
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the polar angle of its
 * spherical coordinates
 */
export function elevation(a: IAutoMovieVector3): number {
  const scale: number = Math.max(Math.abs(a.x), Math.abs(a.y), Math.abs(a.z));
  if (scale === 0) return 0;
  return (
    (atan2Binary64(a.y / scale, hypotBinary64(a.x / scale, a.z / scale)) *
      180) /
    Math.PI
  );
}
