import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { turnOfVector } from "../rotation-vector/turnOfVector";

/**
 * Exponential map from an axis-angle vector in radians, of any length, to a unit quaternion.
 *
 * @reference [GNM](https://github.com/google/GNM): the exponential map and its series
 */
export function fromAxisAngleVector(
  axisAngle: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const turn: Float64Array = new Float64Array(4);
  turnOfVector(axisAngle.x, axisAngle.y, axisAngle.z, turn, 0);
  return { x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! };
}
