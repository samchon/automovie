import type { IAutoMovieVector3 } from "@automovie/interface";

/** The span and its two original endpoints for exact boundary reads. */
export interface IPreparedClosestSegment {
  start: IAutoMovieVector3;
  end: IAutoMovieVector3;
  span: IAutoMovieVector3;
}
