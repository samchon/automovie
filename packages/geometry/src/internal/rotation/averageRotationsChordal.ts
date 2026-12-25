import type { IAutoMovieQuaternion } from "@automovie/interface";

import { nearestRotation } from "./nearestRotation";
import { normalize } from "./quaternion";

/**
 * Weighted chordal L2 mean on `SO(3)`: computes the unique closest proper
 * rotation `R_bar = U diag(1, 1, det(U V^T)) V^T` to `M = sum(w_i R_i)` in
 * binary64, returning `null` if total weight is non-positive or `M` has an
 * ambiguous/singular projection onto `SO(3)`.
 *
 * @reference [GNM](https://github.com/google/GNM): the mean of rotations,
 * `gnm/prediction/fitter/initialization/pnp.py:85-185`,
 * `gnm/prediction/fitter/math.py:359-388` at 786bc242b0c3 (Apache-2.0), and Moakher
 * (2002)
 */
export function averageRotationsChordal(
  rotations: readonly IAutoMovieQuaternion[],
  weights?: readonly number[],
): IAutoMovieQuaternion | null {
  const count: number = rotations.length;
  if (count === 0) return null;
  if (weights !== undefined && weights.length !== count) return null;

  const M: Float64Array = new Float64Array(9);
  let totalWeight: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const w: number = weights === undefined ? 1 : weights[i]!;
    if (w < 0) return null;
    if (w === 0) continue;
    totalWeight += w;
    const q: IAutoMovieQuaternion = normalize(rotations[i]!);
    const xx = q.x * q.x, yy = q.y * q.y, zz = q.z * q.z;
    const xy = q.x * q.y, xz = q.x * q.z, yz = q.y * q.z;
    const wx = q.w * q.x, wy = q.w * q.y, wz = q.w * q.z;
    M[0] = M[0]! + w * (1 - 2 * (yy + zz));
    M[1] = M[1]! + w * (2 * (xy - wz));
    M[2] = M[2]! + w * (2 * (xz + wy));
    M[3] = M[3]! + w * (2 * (xy + wz));
    M[4] = M[4]! + w * (1 - 2 * (xx + zz));
    M[5] = M[5]! + w * (2 * (yz - wx));
    M[6] = M[6]! + w * (2 * (xz - wy));
    M[7] = M[7]! + w * (2 * (yz + wx));
    M[8] = M[8]! + w * (1 - 2 * (xx + yy));
  }
  return totalWeight <= 0 ? null : nearestRotation(M);
}
