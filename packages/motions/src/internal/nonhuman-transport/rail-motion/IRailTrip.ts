import type { AutoMovieCoreMotionPath } from "@automovie/core";
import type { IAutoMovieMotionProfileJerkLimited } from "@automovie/interface";

/** An authored path and a rest-to-rest trip along it. */
export interface IRailTrip {
  /** Prepared world track, including its cant, if any. */
  path: AutoMovieCoreMotionPath.IPrepared;

  /** The leading point's arc distances in metres and its travel limits. */
  run: Omit<IAutoMovieMotionProfileJerkLimited, "type">;
}
