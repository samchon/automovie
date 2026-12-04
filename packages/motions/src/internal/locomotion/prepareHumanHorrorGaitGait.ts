import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";
import { walkWalking } from "../../compose/locomotion/walkWalking";
import type { IHumanHorrorGaitFactors } from "./IHumanHorrorGaitFactors";

/*
 * The walking gait at a factor record's Froude number with its step, lean,
 * drop and arms.
 */
export function prepareHumanHorrorGaitGait(factors: IHumanHorrorGaitFactors): IAutoMovieMotionHumanWalkGait {
  const walking: IAutoMovieMotionHumanWalkGait = walkWalking(factors.froude);
  return {
    ...walking,
    step: (froude: number): number => factors.step * walking.step(froude),
    lean: factors.lean,
    arms: {
      shoulder: factors.swing * walking.arms.shoulder,
      elbow: walking.arms.elbow,
      swing: factors.swing * walking.arms.swing,
    },
    ...(factors.drop === 0
      ? {}
      : { bob: { mean: -factors.drop, amplitude: 0 } }),
  };
}
