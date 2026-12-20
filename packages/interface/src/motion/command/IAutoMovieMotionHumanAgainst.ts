import type { IAutoMovieMotionHumanAgainstStrikes } from "./IAutoMovieMotionHumanAgainstStrikes";
import type { IAutoMovieMotionHumanAgainstTakes } from "./IAutoMovieMotionHumanAgainstTakes";
import type { IAutoMovieMotionHumanAgainstWields } from "./IAutoMovieMotionHumanAgainstWields";

/**
 * Choose inputs from another performer's action at entry.
 */
export type IAutoMovieMotionHumanAgainst =
  | IAutoMovieMotionHumanAgainstStrikes
  | IAutoMovieMotionHumanAgainstWields
  | IAutoMovieMotionHumanAgainstTakes;
