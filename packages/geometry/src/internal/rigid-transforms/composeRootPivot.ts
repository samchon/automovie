import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply, normalize, rotateVector } from "../rotation/quaternion";

/**
 * Compose an external world rigid transform `(R_ext, t_ext)` on the left of a
 * root pose `(R_0, t_0)` whose rotation pivots about bind-pose root joint
 * `bindPivot` (`j_0`):
 *   `R_0' = R_ext * R_0`
 *   `t_0' = R_ext * (t_0 + j_0) - j_0 + t_ext`
 *
 * @reference [GNM](https://github.com/google/GNM): the root pose about its pivot,
 * `gnm/prediction/fitter/math.py:300-355` at 786bc242b0c3 (Apache-2.0)
 */
export function composeRootPivot(
  root: IAutoMovieRigidTransform,
  external: IAutoMovieRigidTransform,
  bindPivot: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  const shifted: IAutoMovieVector3 = {
    x: root.position.x + bindPivot.x,
    y: root.position.y + bindPivot.y,
    z: root.position.z + bindPivot.z,
  };
  const rotated: IAutoMovieVector3 = rotateVector(external.rotation, shifted);
  return {
    position: {
      x: rotated.x - bindPivot.x + external.position.x,
      y: rotated.y - bindPivot.y + external.position.y,
      z: rotated.z - bindPivot.z + external.position.z,
    },
    rotation: normalize(multiply(external.rotation, root.rotation)),
  };
}
