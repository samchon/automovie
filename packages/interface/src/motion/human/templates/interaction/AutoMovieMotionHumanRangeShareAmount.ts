import type { AutoMovieMotionHumanRangeLevel } from "./AutoMovieMotionHumanRangeLevel";
import type { IAutoMovieMotionHumanRangeLevelSource } from "./IAutoMovieMotionHumanRangeLevelSource";
import type { IAutoMovieMotionHumanRangeSavedScaled } from "./IAutoMovieMotionHumanRangeSavedScaled";

/**
 * An amount on the share rungs: a bare level name, a tagged level, or a saved
 * untagged scaled level.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type AutoMovieMotionHumanRangeShareAmount =
  | AutoMovieMotionHumanRangeLevel
  | IAutoMovieMotionHumanRangeLevelSource
  | IAutoMovieMotionHumanRangeSavedScaled;
