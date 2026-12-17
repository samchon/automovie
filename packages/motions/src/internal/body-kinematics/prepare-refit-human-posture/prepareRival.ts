import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLimbGoalWorld } from "../../limb-chain-placement/prepareHumanLimbGoalWorld";

/**
 * Where an arm still to be fitted brings its wrist.
 */
export function prepareRival(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (pose: IAutoMoviePose, coming: IAutoMovieHumanLimbGoal) => IAutoMovieVector3 {
  const world: ReturnType<typeof prepareHumanLimbGoalWorld> = prepareHumanLimbGoalWorld(
    body,
    limb,
  );
  return (
    pose: IAutoMoviePose,
    coming: IAutoMovieHumanLimbGoal,
  ): IAutoMovieVector3 =>
    world(pose, coming).point;
}
