import type { IAutoMovieMotionHumanContactWindowPersonRegion } from "./IAutoMovieMotionHumanContactWindowPersonRegion";

/**
 * {@link IAutoMovieMotionHumanContactWindowPersonRegion} as saved before its
 * `type` tag.
 */
export interface IAutoMovieMotionHumanContactWindowSavedPersonRegion extends Omit<
  IAutoMovieMotionHumanContactWindowPersonRegion,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
