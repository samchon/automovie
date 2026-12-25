import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse, rotateVector } from "./quaternion";

/**
 * Inverse orthogonal Lie-algebra frame conjugation (`Ad_{B^T}`): map an
 * axis-angle vector from world-aligned space into bone-aligned space via
 * `r_bone = B^T * r_world`.
 *
 * @reference [GNM](https://github.com/google/GNM): the change of an axis angle's frame,
 * `gnm/shape/gnm_xnp.py:1082-1129` at 786bc242b0c3 (Apache-2.0)
 */
export function unconjugateAxisAngle(
  basis: IAutoMovieQuaternion,
  axisAngle: IAutoMovieVector3,
): IAutoMovieVector3 {
  return rotateVector(inverse(basis), axisAngle);
}
