import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanManipulate,
} from "@automovie/interface";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/*
 * The interval between presses at the performer's skill: typing's, 0.5 s for a
 * novice to 0.15 s for an elite (Salthouse 1986).
 */
export function readManipulateInterval(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanManipulate.IParams>,
): number {
  return HumanSkill.quantity(context.skill, "speed", 0.5, 0.15);
}
