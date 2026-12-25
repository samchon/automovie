import type { IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64 } from "../../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../../binary64/binary64Operations/sinBinary64";

/**
 * Make the level unit direction of a heading in degrees.
 *
 * Inverse of {@link heading}: returns `(sin heading, 0, cos heading)`.
 *
 * Port of three.js `Vector3.setFromCylindricalCoords` at radius 1 and height 0
 * (MIT, `src/math/Vector3.js`).
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the direction of its
 * cylindrical coordinates
 */
export function fromHeading(heading: number): IAutoMovieVector3 {
  const angle: number = (heading * Math.PI) / 180;
  return { x: sinBinary64(angle), y: 0, z: cosBinary64(angle) };
}
