import type { IAutoMovieMotionHumanWaterPolo } from "@automovie/interface";
import { readGoals } from "../readGoals";

/**
 * Read the direct goals one ball scores in a placed film.
 *
 * The fixed goal's `mouth` aperture is level, its origin on the sill and its
 * +Z toward the field. A drag-free spherical flight scores when it comes from
 * the field and the whole sphere passes inside the mouth before the flight
 * ends, is caught or is thrown again. Skill and seed change nothing.
 *
 * @param props The film, the ball and the fixed goal.
 * @returns The goals in flight order, each at the second the ball clears the
 *   plane.
 * @throws {AutoMovieMotionHumanRefusal} `affordance` on `goal` for a movable
 *   goal or a mouth without positive dimensions or a level frame: fix the goal
 *   with its mouth facing the field.
 */
export function goals(
  props: IAutoMovieMotionHumanWaterPolo.IGoal,
): readonly IAutoMovieMotionHumanWaterPolo.ICue[] {
  return readGoals(props);
}
