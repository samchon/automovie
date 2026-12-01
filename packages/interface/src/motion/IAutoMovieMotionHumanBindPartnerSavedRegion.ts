import type { IAutoMovieMotionHumanBindPartnerRegion } from "./IAutoMovieMotionHumanBindPartnerRegion";

/**
 * {@link IAutoMovieMotionHumanBindPartnerRegion} as saved before its `type`
 * tag.
 */
export interface IAutoMovieMotionHumanBindPartnerSavedRegion extends Omit<
  IAutoMovieMotionHumanBindPartnerRegion,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
