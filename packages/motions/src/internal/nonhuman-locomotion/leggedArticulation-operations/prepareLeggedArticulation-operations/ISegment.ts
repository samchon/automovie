import type { IAutoMovieVector3 } from "@automovie/interface";

/** One polynomial `a + b t + c t^2 + d t^3` of a segment, per component. */
export interface ISegment {
  a: IAutoMovieVector3;
  b: IAutoMovieVector3;
  c: IAutoMovieVector3;
  d: IAutoMovieVector3;
}
