import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import type { IHumanFootHeadingPitch } from "../foot-support/IHumanFootHeadingPitch";
import { humanFootHeadingPitch } from "../foot-support/humanFootHeadingPitch";
import type { IWalkReachTurnBand } from "./IWalkReachTurnBand";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";
import { walkReachPivot as pivot } from "./walkReachPivot";
import { walkReachWeight } from "./walkReachWeight";

/**
 * A foot's band; none where it claims nothing.
 */
export function walkReachTurnBand(
  planned: number,
  foot: IAutoMovieMotionHumanWalkFoot.IScheduled,
): IWalkReachTurnBand | undefined {
  const weight: number = walkReachWeight(foot);
  if (weight <= 0) return undefined;
  const direction: IHumanFootHeadingPitch = humanFootHeadingPitch(
    foot.placement.rotation,
  );
  const turn: number = pivot(planned, direction);
  return {
    pivot: turn,
    heading: direction.heading + turn,
    centre:
      planned +
      AutoMovieEngineMath.wrapDegrees(direction.heading + turn - planned),
    weight,
    half: WALK_REACH_TWIST / weight,
  };
}
