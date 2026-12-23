import type { IAutoMovieMotionHumanEffectorGoal } from "../templates/interaction/IAutoMovieMotionHumanEffectorGoal";

/**
 * Between two goals and back.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanRepeatBetween {
  /** The variant's tag: `between`. */
  type: "between";
  /** The goal each cycle starts and ends at. */
  from: IAutoMovieMotionHumanEffectorGoal;
  /** The goal each cycle turns at. */
  to: IAutoMovieMotionHumanEffectorGoal;
}
