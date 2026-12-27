import type { IAutoMovieResolvedPose } from "@automovie/interface";

/** All bodies at a second as the movement has them. */
export interface IWayPose {
  readonly pose: IAutoMovieResolvedPose;

  /** Seven numbers for each link of each body. */
  readonly places: Float64Array;
}
