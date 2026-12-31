import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILevelFrame } from "./ILevelFrame";
import { prepareLevelFrame } from "./prepareLevelFrame";

/** Use the resultant as up when its component against gravity vanishes or points down. */
export function prepareSupportFrame(
  gravity: IAutoMovieVector3,
  force: IAutoMovieVector3,
  length: number,
): ILevelFrame {
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  const up: IAutoMovieVector3 = fall > 0
    ? AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.normalize(gravity), -1)
    : { x: 0, y: 1, z: 0 };
  // Allow for rounding of the normalized direction and dot product.
  return prepareLevelFrame(
    length > 0 && AutoMovieGeometryVector3.dot(force, up) <= 64 * Number.EPSILON * length
      ? AutoMovieGeometryVector3.normalize(force)
      : up,
  );
}
