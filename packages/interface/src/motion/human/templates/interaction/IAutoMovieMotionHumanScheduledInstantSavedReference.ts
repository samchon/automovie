import type { IAutoMovieMotionHumanScheduledInstantReference } from "./IAutoMovieMotionHumanScheduledInstantReference";

/**
 * An earlier untagged event reference, read as `IReference`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanScheduledInstantSavedReference extends Omit<
  IAutoMovieMotionHumanScheduledInstantReference,
  "type"
> {
  /** Absent: the supplied `of` identifies the variant. */
  type?: never;
}
