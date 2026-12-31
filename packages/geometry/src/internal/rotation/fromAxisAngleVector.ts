import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { turnOfVector } from "../rotation-vector/turnOfVector";

// All input getters finish before the first write. No callback or buffer
// reference escapes between overwriting these four slots and copying them.
const TURN: Float64Array = new Float64Array(4);

/**
 * Exponential map from an axis-angle vector in radians, of any length, to a unit quaternion.
 *
 * @reference [GNM](https://github.com/google/GNM): the exponential map and its series
 */
export function fromAxisAngleVector(
  axisAngle: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const { x, y, z } = axisAngle;
  turnOfVector(x, y, z, TURN, 0);
  return { x: TURN[0]!, y: TURN[1]!, z: TURN[2]!, w: TURN[3]! };
}
