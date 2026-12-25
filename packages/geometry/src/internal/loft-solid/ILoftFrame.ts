import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Place at which a part stands: a rigid transform, turned, moved and reflected
 * as a whole.
 */
export interface ILoftFrame {
  /** Unit directions, square to each other, into which the part's own x, y and z point. */
  readonly axes: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  /** Place of the part's own origin. */
  readonly origin: AutoMovieVector3Tuple;
}
