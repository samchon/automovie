import type {
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * Read one body's selected bone frames for the supplied pose.
 *
 * Each call returns fresh world-space frames.
 */
export interface IHumanPoseBones {
  (
    pose: IAutoMoviePose,
  ): IAutoMovieResolvedBones;
}
