import type { IAutoMovieVector3 } from "@automovie/interface";

/** An observation for certifying the next material interval's margin. */
export interface IRimKey {
  /** The rim's points about its centre, across the normal. */
  relative: readonly IAutoMovieVector3[];

  /** The least distance from the centre to a rim edge. */
  margin: number;
}
