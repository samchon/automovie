import {
  IAutoMovieVector3,
  type IAutoMovieQuaternion,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { subtract } from "../vectors/vector3/subtract";

/**
 * A world point expressed in the frame at `origin` whose inverse orientation is
 * given.
 */
export function localPosition(
  point: IAutoMovieVector3,
  origin: IAutoMovieVector3,
  inverseOrientation: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return rotateVector(
    inverseOrientation,
    subtract(point, origin),
  );
}
