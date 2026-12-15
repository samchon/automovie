import type { IAutoMovieMotionHumanClaspMounted } from "./IAutoMovieMotionHumanClaspMounted";

/** A mounted clasp saved before the carrier mode was tagged. */
export interface IAutoMovieMotionHumanClaspSavedMounted extends Omit<
  IAutoMovieMotionHumanClaspMounted,
  "type"
> {
  /** Absent: the supplied `on` identifies the mounted clasp. */
  type?: never;
}
