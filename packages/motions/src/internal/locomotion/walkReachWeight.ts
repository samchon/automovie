import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import { WALK_REACH_FADE } from "./WALK_REACH_FADE";

/**
 * A scheduled foot's claim on the pelvis.
 * Parameter foot: The foot.
 * Returns: 1 in stance, fading to 0 in mid-swing.
 */
export function walkReachWeight(
  foot: IAutoMovieMotionHumanWalkFoot.IScheduled,
): number {
  if (foot.swing === undefined) return 1;
  const u: number = foot.swing.u;
  return u < 0.5
    ? 1 - WEIGHT(Math.min(1, u / WALK_REACH_FADE))
    : WEIGHT(Math.max(0, (u - (1 - WALK_REACH_FADE)) / WALK_REACH_FADE));
}

/**
 * The minimum-jerk share a claim fades by.
 */
const WEIGHT: (u: number) => number =
  AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
