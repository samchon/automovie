import type {
  IAutoMoviePose,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/**
 * What a fit starts from.
 */
export interface IOptions {
  /**
   * A pose whose joints replace clinical zero for unset bones, such as a
   * transition's displayed pose; its root is ignored.
   */
  base?: IAutoMoviePose | undefined;

  /**
   * Each limb's nearby fit to continue; a limb not named is solved cold.
   */
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear | undefined;
}
