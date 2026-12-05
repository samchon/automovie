import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanLimbChain } from "./humanLimbChain";

/**
 * The fit's own request for a limb toward a world goal.
 */
export function prepareHumanLimbRequest(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  pose: IAutoMoviePose,
  goal: Pick<IAutoMovieHumanLimbGoal, "point" | "bend" | "rotation">,
) => IAutoMovieFitChainToTargetProps {
  const chain: IAutoMoviePlantChain = humanLimbChain(limb);
  return (
    pose: IAutoMoviePose,
    goal: Pick<IAutoMovieHumanLimbGoal, "point" | "bend" | "rotation">,
  ): IAutoMovieFitChainToTargetProps => ({
    skeleton: body.skeleton,
    pose,
    chain,
    target: goal.point,
    bend: goal.bend,
    ...(goal.rotation === undefined ? {} : { effectorRotation: goal.rotation }),
    topology: body.topology,
    jointAxes: AutoMovieEngineHumanoidJointAxes,
    restFrames: AutoMovieEngineHumanoidRestFrame,
  });
}
