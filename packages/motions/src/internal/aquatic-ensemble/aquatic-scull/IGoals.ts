import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/**
 * The stroke before its arms are traced (`goals`).
 */
export interface IGoals {
  /**
   * The plan whose posture writes each arm's goal on its handle.
   */
  plan: IAutoMovieMotionHumanActionPlan;

  /**
   * The handles' fastest speed over the plan, metres a second: the pace the
   * arms' trajectory is admitted against (`precisionStrokePeak`).
   */
  pace: number;
}
