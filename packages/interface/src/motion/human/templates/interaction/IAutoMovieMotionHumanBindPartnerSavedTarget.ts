import type { IAutoMovieMotionHumanBindPartnerTarget } from "./IAutoMovieMotionHumanBindPartnerTarget";

/**
 * {@link IAutoMovieMotionHumanBindPartnerTarget} as saved before its `type`
 * tag.
 */
export interface IAutoMovieMotionHumanBindPartnerSavedTarget extends Omit<
  IAutoMovieMotionHumanBindPartnerTarget,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
