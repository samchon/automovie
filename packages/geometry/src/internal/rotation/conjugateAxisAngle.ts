import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "./quaternion";

/**
 * Orthogonal Lie-algebra frame conjugation (`Ad_B`): map an axis-angle vector
 * from bone-aligned space into world-aligned space via `r_world = B * r_bone`.
 *
 * @reference [GNM](https://github.com/google/GNM): the change of an axis angle's frame
 */
export function conjugateAxisAngle(
  basis: IAutoMovieQuaternion,
  axisAngle: IAutoMovieVector3,
): IAutoMovieVector3 {
  return rotateVector(basis, axisAngle);
}
