import type { IAutoMovieMotionHumanFitGoals } from "./IAutoMovieMotionHumanFitGoals";

/** An inclusive range of included angles. */
export interface IAutoMovieMotionHumanFitGoalsRangeDegrees
  extends IAutoMovieMotionHumanFitGoals.IRange {
  /** Discriminant of the angle range. */
  type: "range";

  /** Never present: a range states no exact value. */
  value?: never;
}
