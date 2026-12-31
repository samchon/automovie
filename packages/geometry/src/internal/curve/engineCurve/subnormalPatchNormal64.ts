import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";

const LEAST_NORMAL: number = powerOfTwo(-1022);

/**
 * For a positive subnormal length, scale the components before measuring
 * again. Rounding the length can spoil the unit magnitude, and its
 * reciprocal can overflow. Reuse the caller's length in the ordinary case.
 */
export function subnormalPatchNormal64(
  length: number,
  x: number,
  y: number,
  z: number,
): AutoMovieVector3Tuple | null {
  return length < LEAST_NORMAL ? AutoMovieGeometrySolidVector.unit([x, y, z]) : null;
}
