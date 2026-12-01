import { IAutoMovieVector3 } from "@automovie/interface";

/** A line segment between two world points. */
export interface ISegment {
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
}
