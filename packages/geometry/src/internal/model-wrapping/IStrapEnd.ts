import type { IAutoMovieVector3 } from "@automovie/interface";

/** A place that a strap passes, at rest on the parts. */
export interface IStrapEnd {
  readonly point: IAutoMovieVector3;
  /** Unit direction away from the nearest part. */
  readonly out: IAutoMovieVector3;
}
