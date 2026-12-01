import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** A socket point saved as a bare vector before the `type` tag. */
export interface IAutoMovieMotionHumanContactWindowSavedSocketPoint extends IAutoMovieVector3 {
  /** Absent from a record saved before the tag. */
  type?: never;
  name?: never;
  point?: never;
}
