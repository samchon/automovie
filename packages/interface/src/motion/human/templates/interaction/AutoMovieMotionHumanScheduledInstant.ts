import type { IAutoMovieMotionHumanScheduledInstantSavedReference } from "./IAutoMovieMotionHumanScheduledInstantSavedReference";
import type { IAutoMovieMotionHumanScheduledInstantSource } from "./IAutoMovieMotionHumanScheduledInstantSource";

/**
 * A scheduled instant expressed as film seconds or a reference to a named
 * action event with an optional occurrence and seconds offset. Layer and
 * prop-track scheduling resolve the same representation.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type AutoMovieMotionHumanScheduledInstant =
  | number
  | IAutoMovieMotionHumanScheduledInstantSource
  | IAutoMovieMotionHumanScheduledInstantSavedReference;
