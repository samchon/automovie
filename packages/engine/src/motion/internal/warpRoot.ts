import type {
  IAutoMovieTransform,
  IAutoMovieWarpRoot,
} from "@automovie/interface";

import { AutoMovieEngineMotionWarp } from "../AutoMovieEngineMotionWarp";

/*
 * Warp a motion's root so it arrives at a different place and heading by a
 * named instant, leaving the motion's own shape intact.
 *
 * Motion warping (Witkin and Popović, SIGGRAPH 1995) adds a smooth displacement
 * map to a clip so it meets new keyframe constraints. Here the displacement
 * (`translation`, metres, and `yaw`, degrees about +Y) is spread over `[start,
 * end]` seconds by the minimum-jerk share (`AutoMovieEngineMotionWarp.share`),
 * so the warp adds no velocity or acceleration discontinuity at either end of
 * the window; before the window the root is the source's, after it the full
 * displacement holds. The yaw turns the root about +Y in the parent frame
 * before the translation is added.
 * Parameter root: The source root at the instant.
 * Parameter warp: The displacement and its window.
 * Parameter seconds: The instant.
 * Returns: The warped root.
 */
export function warpRoot(
  root: IAutoMovieTransform,
  warp: IAutoMovieWarpRoot.IWarp,
  seconds: number,
): IAutoMovieTransform {
  if (warp.end <= warp.start)
    throw new Error("A root warp window moves forward");
  const s: number = AutoMovieEngineMotionWarp.share(
    warp.start,
    warp.end,
    seconds,
  );
  return {
    translation: AutoMovieEngineMotionWarp.apply(root.translation, warp, s),
    rotation: AutoMovieEngineMotionWarp.rotate(root.rotation, warp, s),
    scale: root.scale,
  };
}
