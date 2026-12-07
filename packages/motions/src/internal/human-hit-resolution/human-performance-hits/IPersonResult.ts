import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieVector3,
} from "@automovie/interface";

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
