import type { AutoMovieMotionHumanRangeLevel } from "./AutoMovieMotionHumanRangeLevel";
import type { IAutoMovieMotionHumanRangeLevelSource } from "./IAutoMovieMotionHumanRangeLevelSource";

/**
 * An amount on the share rungs: a bare level name or a tagged level.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type AutoMovieMotionHumanRangeShareAmount =
  | AutoMovieMotionHumanRangeLevel
  | IAutoMovieMotionHumanRangeLevelSource;
