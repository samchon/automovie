import type { IAutoMovieMotionHumanEffectorGoal } from "./IAutoMovieMotionHumanEffectorGoal";

/** Between two goals and back. */
export interface IAutoMovieMotionHumanRepeatBetween {
  type: "between";
  /** The goal each cycle starts and ends at. */
  from: IAutoMovieMotionHumanEffectorGoal;
  /** The goal each cycle turns at. */
  to: IAutoMovieMotionHumanEffectorGoal;
}
