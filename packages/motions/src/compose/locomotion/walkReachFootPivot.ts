import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import { walkReachPivot as pivot } from "./walkReachPivot";
import { walkReachWeight } from "./walkReachWeight";

/*
 * One scheduled foot's toe pivot, in degrees. Contact classification only
 * needs this foot, whereas pelvis heading depends on both stance bands.
 */
export function walkReachFootPivot(
  planned: number,
  foot: IAutoMovieMotionHumanWalkFoot.IScheduled,
): number {
  return walkReachWeight(foot) > 0
    ? pivot(planned, humanFootHeadingPitch(foot.placement.rotation))
    : 0;
}
