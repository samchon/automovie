import type { IAutoMovieMotionHumanScheduledInstantSavedReference } from "./IAutoMovieMotionHumanScheduledInstantSavedReference";
import type { IAutoMovieMotionHumanScheduledInstantSource } from "./IAutoMovieMotionHumanScheduledInstantSource";

/**
 * A scheduled instant expressed as film seconds or a reference to a named
 * action event with an optional occurrence and seconds offset. Layer and
 * prop-track scheduling resolve the same representation.
 */
export type AutoMovieMotionHumanScheduledInstant =
  | number
  | IAutoMovieMotionHumanScheduledInstantSource
  | IAutoMovieMotionHumanScheduledInstantSavedReference;
