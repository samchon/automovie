import type { IAutoMovieMotionHumanRangeLevel } from "./IAutoMovieMotionHumanRangeLevel";
import type { IAutoMovieMotionHumanRangeScaled } from "./IAutoMovieMotionHumanRangeScaled";

/**
 * A tagged amount on the share rungs: a level, plain or scaled.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanRangeLevelSource =
  | IAutoMovieMotionHumanRangeLevel
  | IAutoMovieMotionHumanRangeScaled;
