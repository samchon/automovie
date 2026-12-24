import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMoving } from "./IMoving";

/**
 * Metres per second with which a point moves that goes along with a frame.
 *
 * @param arm From the origin of the frame to the point, metres in the axes of the velocity.
 */
export function speedOfPoint(
  { linear, angular }: IMoving["velocity"],
  arm: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.addScaled(
    linear,
    AutoMovieGeometryVector3.cross(angular, arm),
    AutoMovieGeometryMath.radians(1),
  );
}
