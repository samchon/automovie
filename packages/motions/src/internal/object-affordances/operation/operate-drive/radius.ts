import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { foot as operateDriveFoot } from "./foot";

/**
 * A point's distance from a hinge line, metres: the handle's radius about it,
 * the horizontal distance for a vertical line given by a point.
 * Parameter line: The line.
 * Parameter point: The point.
 * Returns: The radius.
 */
export function radius(
  line: IAutoMovieMotionHumanOperateDrive.IHinge,
  point: IAutoMovieVector3,
): number {
  return line.axis === undefined
    ? AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          { ...point, y: 0 },
          { ...line.point, y: 0 },
        ),
      )
    : AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(point, operateDriveFoot(line, point)),
      );
}
