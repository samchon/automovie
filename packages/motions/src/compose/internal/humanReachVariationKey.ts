import type { IAutoMovieMotionHumanEffectorGoal } from "@automovie/interface";

/*
 * The variation key of a goal: `reach.<effector>`.
 */
export function humanReachVariationKey(goal: IAutoMovieMotionHumanEffectorGoal): string {
  return `reach.${goal.effector.type}`;
}
