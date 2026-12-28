import type { IAutoMovieQuaternion } from "@automovie/interface";

import { ceilLog2Binary64 } from "../binary64/binary64Operations/ceilLog2Binary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { nearestRotation } from "./nearestRotation";
import { normalize } from "./quaternion";

/**
 * Weighted chordal L2 mean on `SO(3)`: computes the unique closest proper
 * rotation `R_bar = U diag(1, 1, det(U V^T)) V^T` to `M = sum(w_i R_i)` in
 * binary64, returning `null` if total weight is non-positive or `M` has an
 * ambiguous/singular projection onto `SO(3)`.
 *
 * @reference [GNM](https://github.com/google/GNM): the chordal mean of rotations,
 * following Moakher (2002)
 */
export function averageRotationsChordal(
  rotations: readonly IAutoMovieQuaternion[],
  weights?: readonly number[],
): IAutoMovieQuaternion | null {
  const count: number = rotations.length;
  if (count === 0) return null;
  if (weights !== undefined && weights.length !== count) return null;

  let maxWeight: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const w: number = weights === undefined ? 1 : weights[i]!;
    if (w < 0) return null;
    if (w > maxWeight) maxWeight = w;
  }
  if (maxWeight <= 0) return null;

  const exp: number = -ceilLog2Binary64(maxWeight);
  const halfExp: number = Math.trunc(exp / 2);
  const wScaleA: number = powerOfTwo(halfExp);
  const wScaleB: number = powerOfTwo(exp - halfExp);

  const M: Float64Array = new Float64Array(9);
  let totalWeight: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const rawW: number = weights === undefined ? 1 : weights[i]!;
    if (rawW === 0) continue;
    // Exact power-of-two weight scaling preserves exact cancellations without division rounding.
    const w: number = rawW * wScaleA * wScaleB;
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
  let maxEntry: number = 0;
  for (let k: number = 0; k < 9; ++k) {
    const abs: number = Math.abs(M[k]!);
    if (abs > maxEntry) maxEntry = abs;
  }
  // Reject cancelled zero sums before normalizing so rounding noise never projects onto identity.
  if (maxEntry <= 64 * Number.EPSILON * totalWeight) return null;
  for (let k: number = 0; k < 9; ++k) M[k] = M[k]! / maxEntry;
  return nearestRotation(M);
}
