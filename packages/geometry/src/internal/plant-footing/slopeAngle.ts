import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Angle between a normal of any length and up, degrees from 0 to 180. */
export function slopeAngle(normal: IAutoMovieVector3): number {
  return atan2Binary64(hypotBinary64(normal.x, normal.z), normal.y) * 180 /
    Math.PI;
}
