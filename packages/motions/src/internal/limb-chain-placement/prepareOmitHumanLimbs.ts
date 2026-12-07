import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../body-kinematics/HUMAN_POSTURE_LIMBS";

/**
 * A posture's limb goals without some limbs, whose joints are written instead.
 */
export function prepareOmitHumanLimbs(
  omitted: readonly AutoMovieHumanLimb[],
): (
  goals: IAutoMovieMotionHumanPosture["limbs"],
) => IAutoMovieMotionHumanPosture["limbs"] {
  const limbs: AutoMovieHumanLimb[] = HUMAN_POSTURE_LIMBS.filter(
    (limb): boolean => !omitted.includes(limb),
  );
  return (
    goals: IAutoMovieMotionHumanPosture["limbs"],
  ): IAutoMovieMotionHumanPosture["limbs"] => {
    const kept: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const limb of limbs) {
      const goal = goals[limb];
      if (goal !== undefined) kept[limb] = goal;
    }
    return kept;
  };
}
