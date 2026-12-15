import type { IAutoMovieMotionHumanEffectorGoal } from "../templates/interaction/IAutoMovieMotionHumanEffectorGoal";

/** Between two goals and back. */
export interface IAutoMovieMotionHumanRepeatBetween {
  /** The variant's tag: `between`. */
  type: "between";
  /** The goal each cycle starts and ends at. */
  from: IAutoMovieMotionHumanEffectorGoal;
  /** The goal each cycle turns at. */
  to: IAutoMovieMotionHumanEffectorGoal;
}
