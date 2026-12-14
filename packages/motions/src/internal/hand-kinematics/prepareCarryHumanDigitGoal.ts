import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IHumanDigitCarried } from "./IHumanDigitCarried";

/**
 * A goal's point and normal carried from a bone's posed frame into the world.
 */
export function prepareCarryHumanDigitGoal(
  body: IAutoMovieMotionHumanBody,
): (
  pose: IAutoMoviePose,
  bone: AutoMovieHumanoidBone,
  goal: IAutoMovieHumanDigitGoal,
) => IHumanDigitCarried {
  return (
    pose: IAutoMoviePose,
    bone: AutoMovieHumanoidBone,
    goal: IAutoMovieHumanDigitGoal,
  ): IHumanDigitCarried => {
    const placed: IAutoMovieResolvedBone = preparePoseBones(body, [bone])(pose)[
    AutoMovieCoreBoneIndex[bone]
  ]!;
    return {
    point: AutoMovieCoreVector3.add(
      placed.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(
        placed.worldRotation,
        goal.point,
      ),
    ),
    ...(goal.normal === undefined
      ? {}
      : {
          normal: AutoMovieCoreQuaternion.rotateVector(
            placed.worldRotation,
            goal.normal,
          ),
        }),
  };
  };
}
