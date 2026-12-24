import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILimbCandidate } from "./ILimbCandidate";
import type { ILimbFailure } from "./ILimbFailure";
import type { ILimbHinge } from "./ILimbHinge";
import type { ILimbPlacement } from "./ILimbPlacement";
import type { ILimbSolver } from "./ILimbSolver";
import type { ILimbTarget } from "./ILimbTarget";
import { measureLimb } from "./measureLimb";
import { prepareFreeLimb } from "./prepareFreeLimb";
import { prepareHingedLimb } from "./prepareHingedLimb";

// Resolved entry-frame offsets, root to middle and middle to effector (m).
// ozz-animation 744eb9d99f606eda849acb0b1204f7a3dc20bca1,
// samples/foot_ik/sample_foot_ik.cc:349-380 and src/animation/runtime/ik_two_bone_job.cc:51-90.
export function prepareLimbIK(
  upper: IAutoMovieVector3,
  lower: IAutoMovieVector3,
  hinge?: ILimbHinge,
): ILimbSolver | ILimbFailure {
  const first: IAutoMovieVector3 = V.copy(upper);
  const second: IAutoMovieVector3 = V.copy(lower);
  const a: number = V.length(first);
  const b: number = V.length(second);
  if (!(a > 0 && b > 0)) return { success: false, type: "segment" };
  if (!(a + b <=
    Number.MAX_VALUE))
    return { success: false, type: "uncertain" };
  const prepared: ILimbPlacement | ILimbFailure = hinge === undefined
    ? prepareFreeLimb(first, second, a, b)
    : prepareHingedLimb(first, second, hinge);
  if (!prepared.success) return prepared;
  const { minimum, maximum, place } = prepared;
  function solve(target: ILimbTarget): ILimbCandidate | ILimbFailure {
    if (!(target.weight >= 0 && target.weight <= 1))
      return { success: false, type: "range" };
    const distance: number = V.length(target.point);
    if (!(distance <=
      Number.MAX_VALUE))
      return { success: false, type: "uncertain" };
    const miss: number = Math.max(0, minimum - distance, distance - maximum);
    if (target.weight === 0) {
      const identity: IAutoMovieQuaternion = Q.identity();
      return measureLimb(
        first,
        second,
        identity,
        identity,
        target,
        miss,
        false,
      );
    }
    if (distance === 0) return { success: false, type: "direction" };
    const direction: IAutoMovieVector3 = V.normalize(target.point);
    const normal: IAutoMovieVector3 = V.cross(
      direction,
      V.normalize(target.pole),
    );
    if (!(V.length(normal) > 0)) return { success: false, type: "pole" };
    return place(target, distance, direction, V.normalize(normal), miss);
  }
  return { success: true, minimum, maximum, solve };
}
