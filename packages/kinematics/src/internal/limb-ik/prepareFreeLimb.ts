import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryTwoBoneReachOperations as Triangle,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTwoBoneIK,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILimbCandidate } from "./ILimbCandidate";
import type { ILimbFailure } from "./ILimbFailure";
import type { ILimbPlacement } from "./ILimbPlacement";
import type { ILimbTarget } from "./ILimbTarget";
import { measureLimb } from "./measureLimb";

// The two rays of the triangle in ozz-animation 744eb9d,
// src/animation/runtime/ik_two_bone_job.cc:164-220, expressed in the
// requested pole plane. A free middle joint can aim each link directly.
export function prepareFreeLimb(
  first: IAutoMovieVector3,
  second: IAutoMovieVector3,
  a: number,
  b: number,
): ILimbPlacement | ILimbFailure {
  const minimum: number = Math.abs(a - b);
  const maximum: number = a + b;
  if (minimum === maximum) return { success: false, type: "uncertain" };
  const triangle: ReturnType<typeof Triangle.prepareSolveTwoBoneIK> = Triangle.prepareSolveTwoBoneIK(
    a,
    b,
  );
  const aimUpper: ReturnType<typeof R.prepareShortestArcFrom> = R.prepareShortestArcFrom(
    first,
  );
  const aimLower: ReturnType<typeof R.prepareShortestArcFrom> = R.prepareShortestArcFrom(
    second,
  );
  function place(
    target: ILimbTarget,
    distance: number,
    direction: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    reachError: number,
  ): ILimbCandidate | ILimbFailure {
    const plane: IAutoMovieVector3 = target.twistRadians === 0
      ? normal
      : Q.rotateVector(
          R.axisAngle(direction, target.twistRadians * R.RAD2DEG),
          normal,
        );
    const turn: ReturnType<typeof Q.prepareAxisAngle> = Q.prepareAxisAngle(
      plane,
    );
    const angles: IAutoMovieTwoBoneIK = triangle(distance);
    const lift: number = distance >= maximum
      ? 0
      : distance <= minimum
        ? a < b
          ? 180
          : 0
        : angles.lift;
    const bend: number = distance >= maximum
      ? 180
      : distance <= minimum
        ? 0
        : angles.bend;
    const root: IAutoMovieQuaternion = aimUpper(
      Q.rotateVector(turn(lift), direction),
    );
    const forearm: IAutoMovieVector3 = Q.rotateVector(
      turn(lift + bend - 180),
      direction,
    );
    const elbow: IAutoMovieQuaternion = aimLower(
      Q.rotateVector(Q.inverse(root), forearm),
    );
    return measureLimb(first, second, root, elbow, target, reachError, false);
  }
  return { success: true, minimum, maximum, place };
}
