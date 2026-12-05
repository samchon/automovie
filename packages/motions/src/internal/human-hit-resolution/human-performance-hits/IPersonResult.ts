import type { AutoMovieHumanoidBone, IAutoMovieVector3, AutoMovieHumanoidRegion } from "@automovie/interface";

/**
 * The record of `IPersonResult`'s site.
 */
export type IPersonResult = {
  distance: number;
  bone: AutoMovieHumanoidBone;
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  region?: AutoMovieHumanoidRegion;
};
