import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The record of `IStaggerLeanWalk`'s site.
 */
export type IStaggerLeanWalk = {
  trajectory: (t: number) => IAutoMovieVector3;
  extrapolated: (t: number) => IAutoMovieVector3;
  centre: IAutoMovieVector3;
};
