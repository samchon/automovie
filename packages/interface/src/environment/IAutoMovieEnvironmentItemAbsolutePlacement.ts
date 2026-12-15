import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** A position in environment-local metres. */
export interface IAutoMovieEnvironmentItemAbsolutePlacement extends IAutoMovieVector3 {
  /**
   * Discriminant of the absolute placement; may be omitted, in which case the
   * coordinates and the missing `anchor` identify it.
   */
  type?: "absolute";

  /** Never present: an absolute placement attaches to no anchor. */
  anchor?: never;

  /** Never present: an absolute placement has no anchor offset. */
  offset?: never;
}
