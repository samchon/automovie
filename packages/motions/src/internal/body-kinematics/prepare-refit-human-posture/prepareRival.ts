import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLimbGoalWorld } from "../../limb-chain-placement/prepareHumanLimbGoalWorld";
import { preparePoseBones } from "../preparePoseBones";

/**
 * Where an arm still to be fitted brings its wrist.
 */
export function prepareRival(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (pose: IAutoMoviePose, coming: IAutoMovieHumanLimbGoal) => IAutoMovieVector3 {
  const world = prepareHumanLimbGoalWorld(body, limb);
  return (
    pose: IAutoMoviePose,
    coming: IAutoMovieHumanLimbGoal,
  ): IAutoMovieVector3 =>
    world(
      pose,
      coming,
      (): IAutoMovieResolvedBones =>
        preparePoseBones(
          body,
          coming.on === undefined ? undefined : [coming.on],
        )(pose),
    ).point;
}
