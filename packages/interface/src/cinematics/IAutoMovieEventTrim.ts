import type { IAutoMovieCompilerLocation } from "../compiler";

/**
 * Resolve a central span from two event ids in the untrimmed shot.
 *
 * Each id must resolve exactly once and the end must follow the start.
 * Keep both shot-local instants for comparisons even when adding the
 * duration to the start would round to a different end.
 */
export interface IAutoMovieEventTrim {
  readonly type: "events";
  readonly location?: IAutoMovieCompilerLocation;
  /** Inclusive event id in this shot. */
  readonly start: string;
  /** Exclusive event id in this shot. */
  readonly end: string;
}
