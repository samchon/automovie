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
import type { ILimbTarget } from "./ILimbTarget";
import { weightLimbRotation } from "./weightLimbRotation";

// Forward evaluation after blending. A partial correction can miss even a
// reachable goal (ozz-animation 744eb9d, test/animation/runtime/ik_two_bone_job_tests.cc:674-690).
export function measureLimb(
  first: IAutoMovieVector3,
  second: IAutoMovieVector3,
  root: IAutoMovieQuaternion,
  elbow: IAutoMovieQuaternion,
  target: ILimbTarget,
  reachError: number,
  limited: boolean,
): ILimbCandidate | ILimbFailure {
  const upper: IAutoMovieQuaternion = weightLimbRotation(root, target.weight);
  const lower: IAutoMovieQuaternion = weightLimbRotation(elbow, target.weight);
  const middle: IAutoMovieVector3 = Q.rotateVector(upper, first);
  const end: IAutoMovieVector3 = V.add(
    middle,
    Q.rotateVector(Q.multiply(upper, lower), second),
  );
  const positionError: number = V.distance(end, target.point);
  if (!(positionError <= Number.MAX_VALUE && reachError <= Number.MAX_VALUE))
    return { success: false, type: "uncertain" };
  return {
    success: true,
    upper,
    lower,
    middle,
    end,
    reachError,
    limited,
    positionError,
  };
}
