import type { IAutoMovieMotionHumanRangeLevel } from "./IAutoMovieMotionHumanRangeLevel";
import type { IAutoMovieMotionHumanRangeScaled } from "./IAutoMovieMotionHumanRangeScaled";

/** A tagged amount on the share rungs: a level, plain or scaled. */
export type IAutoMovieMotionHumanRangeLevelSource =
  | IAutoMovieMotionHumanRangeLevel
  | IAutoMovieMotionHumanRangeScaled;
