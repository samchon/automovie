import type { IAutoMovieMotionHumanScheduledInstantReference } from "./IAutoMovieMotionHumanScheduledInstantReference";

/** An earlier untagged event reference, read as `IReference`. */
export interface IAutoMovieMotionHumanScheduledInstantSavedReference extends Omit<
  IAutoMovieMotionHumanScheduledInstantReference,
  "type"
> {
  /** Absent: the supplied `of` identifies the variant. */
  type?: never;
}
