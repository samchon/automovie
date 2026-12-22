import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "./quaternion";

/**
 * Orthogonal Lie-algebra frame conjugation (`Ad_B`): map an axis-angle vector
 * from bone-aligned space into world-aligned space via `r_world = B * r_bone`.
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/shape/gnm_xnp.py:1082-1129`.
 */
export function conjugateAxisAngle(
  basis: IAutoMovieQuaternion,
  axisAngle: IAutoMovieVector3,
): IAutoMovieVector3 {
  return rotateVector(basis, axisAngle);
}
