import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanChannelLimbs } from "./IHumanChannelLimbs";

/**
 * The limb goals of a merge, each present one taken from the written posture
 * when its limb is claimed and from the base otherwise.
 */
export function mergeHumanChannelLimbs(
  claims: IHumanChannelLimbs,
  base: IAutoMovieMotionHumanPosture["limbs"],
  written: IAutoMovieMotionHumanPosture["limbs"],
): IAutoMovieMotionHumanPosture["limbs"] {
  const leftArm: IAutoMovieHumanLimbGoal | undefined = (
    claims.leftArm ? written : base
  ).leftArm;
  const rightArm: IAutoMovieHumanLimbGoal | undefined = (
    claims.rightArm ? written : base
  ).rightArm;
  const leftLeg: IAutoMovieHumanLimbGoal | undefined = (
    claims.leftLeg ? written : base
  ).leftLeg;
  const rightLeg: IAutoMovieHumanLimbGoal | undefined = (
    claims.rightLeg ? written : base
  ).rightLeg;
  return {
    ...(leftArm === undefined ? {} : { leftArm }),
    ...(rightArm === undefined ? {} : { rightArm }),
    ...(leftLeg === undefined ? {} : { leftLeg }),
    ...(rightLeg === undefined ? {} : { rightLeg }),
  };
}
