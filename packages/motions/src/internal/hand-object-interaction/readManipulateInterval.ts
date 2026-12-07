import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanManipulate,
} from "@automovie/interface";

import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";

/**
 * The interval between presses at the performer's skill: typing's, 0.5 s for a
 * novice to 0.15 s for an elite (Salthouse 1986).
 */
export function readManipulateInterval(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanManipulate.IParams>,
): number {
  return humanSkillQuantity(context.skill, "speed", 0.5, 0.15);
}
