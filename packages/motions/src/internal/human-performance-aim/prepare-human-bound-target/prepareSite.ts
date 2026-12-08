import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";

/**
 * The site itself, wherever it was aimed at.
 */
export function prepareSite(
  site: IAutoMovieMotionFrameTargetSite,
): () => IAutoMovieMotionFrameTarget {
  return (): IAutoMovieMotionFrameTarget => site;
}
