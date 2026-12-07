import type { IAutoMovieMotionHumanWaterPolo } from "@automovie/interface";

import { readGoals } from "../readGoals";

/**
 * Read the direct goals one ball scores in a placed film.
 *
 * @throws {AutoMovieMotionHumanRefusal} `affordance` on `goal` for a movable
 *   goal or a mouth without positive dimensions or a level frame: fix the goal
 *   with its mouth facing the field.
 */
export function goals(
  props: IAutoMovieMotionHumanWaterPolo.IGoal,
): readonly IAutoMovieMotionHumanWaterPolo.ICue[] {
  return readGoals(props);
}
