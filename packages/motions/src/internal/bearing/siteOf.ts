import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";

/**
 * The entity site a target names through any offsets, or null.
 */
export function siteOf(
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionFrameTargetSite | null {
  if (target.type === "site") return target;
  if (target.type === "offset") return siteOf(target.of);
  return null;
}
