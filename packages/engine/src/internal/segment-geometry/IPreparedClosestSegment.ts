import type { IAutoMovieVector3 } from "@automovie/interface";

/** A segment's raw span, with its start borrowed from the caller. */
export interface IPreparedClosestSegment {
  start: IAutoMovieVector3;
  span: IAutoMovieVector3;
}
