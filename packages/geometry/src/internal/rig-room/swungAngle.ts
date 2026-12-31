import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";

/** The angle between two unit directions, degrees, and its sine. */
export function swungAngle(
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): { readonly angle: number; readonly sine: number } {
  const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(from, direction);
  const sine: number = hypotBinary64(x, y, z);
  return {
    angle: atan2Binary64(sine, AutoMovieGeometryVector3.dot(from, direction)) * RAD2DEG,
    sine,
  };
}
