import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelFrame } from "./ILevelFrame";
import { prepareLevelFrame } from "./prepareLevelFrame";

/** Use the resultant as up when its component against gravity vanishes or points down. */
export function prepareSupportFrame(
  gravity: Vector,
  force: Vector,
  length: number,
): ILevelFrame {
  const fall: number = V.length(gravity);
  const up: Vector = fall > 0
    ? V.scale(V.normalize(gravity), -1)
    : { x: 0, y: 1, z: 0 };
  // Allow for rounding of the normalized direction and dot product.
  return prepareLevelFrame(
    length > 0 && V.dot(force, up) <= 64 * Number.EPSILON * length
      ? V.normalize(force)
      : up,
  );
}
