import type { IAutoMovieMotionHumanFitGoals } from "./IAutoMovieMotionHumanFitGoals";

/**
 * An inclusive range of included angles.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFitGoalsRangeDegrees
  extends IAutoMovieMotionHumanFitGoals.IRange {
  /** Discriminant of the angle range. */
  type: "range";

  /** Never present: a range states no exact value. */
  value?: never;
}
