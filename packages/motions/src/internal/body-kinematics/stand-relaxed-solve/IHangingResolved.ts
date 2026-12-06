import type {
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * A hanging candidate's shaped pose and its bones.
 */
export interface IHangingResolved {
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
}
