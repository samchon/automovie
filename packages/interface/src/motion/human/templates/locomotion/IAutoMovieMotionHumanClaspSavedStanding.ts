import type { IAutoMovieMotionHumanClaspStanding } from "./IAutoMovieMotionHumanClaspStanding";

/** A standing clasp saved before the carrier mode was tagged. */
export interface IAutoMovieMotionHumanClaspSavedStanding extends Omit<
  IAutoMovieMotionHumanClaspStanding,
  "type"
> {
  /** Absent: the missing `on` identifies the standing clasp. */
  type?: never;
}
