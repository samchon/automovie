import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** A socket point saved as a bare vector before the `type` tag. */
export interface IAutoMovieMotionHumanContactWindowSavedSocketPoint extends IAutoMovieVector3 {
  /** Absent from a record saved before the tag. */
  type?: never;
  /** Absent from a bare point. */
  name?: never;
  /** Absent from a bare point. */
  point?: never;
}
