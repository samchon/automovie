import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareRefitHumanPosture } from "../../posture/internal/prepareRefitHumanPosture";

/*
 * Refit every planted goal on an already clamped displayed pose, the planted
 * stage of one read. With plants, attachment admission precedes resolution even
 * on cold queries; without any, the pose is the result.
 * Parameter body: The performer whose unchanged rig resolves the goals.
 * Returns: The reader of the resolver's pose, seeds and values with their
 * original ownership, at the pose after the displayed evaluator's final clamp
 * and the current complete goals, including carried or stopped ones.
 */
export function prepareFitHumanPlants(
  body: IAutoMovieMotionHumanBody,
): (
  pose: IAutoMoviePose,
  limbs: IAutoMovieMotionHumanPosture["limbs"],
) => IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  const refit: ReturnType<typeof prepareRefitHumanPosture> =
    prepareRefitHumanPosture(body);
  return (
    pose: IAutoMoviePose,
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded => {
    const selected: [string, IAutoMovieHumanLimbGoal][] = Object.entries(
      limbs,
    ).filter(
      ([, goal]: [string, IAutoMovieHumanLimbGoal]): boolean =>
        goal.planted === true,
    );
    if (selected.length === 0) return { pose, seeds: {}, values: {} };

    // The pose is this evaluation's own clamped intermediate, so the private
    // refit may share its untouched records instead of issuing clones.
    return refit(pose, Object.fromEntries(selected), {});
  };
}
