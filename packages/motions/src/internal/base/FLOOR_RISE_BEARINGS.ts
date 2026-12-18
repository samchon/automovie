import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import type { FloorRiseBearing } from "./FloorRiseBearing";

/**
 * What each stance of a rise from the floor bears on, by VanSant's regions
 * (1988, Phys Ther 68:185).
 */
export const FLOOR_RISE_BEARINGS: Readonly<
  Record<IAutoMovieMotionHumanBase.RiseStage, readonly FloorRiseBearing[]>
> = {
  sit: ["seat", "leadFoot", "trailFoot", "leadHand", "trailHand"],
  squat: ["leadFoot", "trailFoot"],
  prone: ["front"],
  palmsDown: ["front", "leadHand", "trailHand"],
  quadruped: [
    "leadHand",
    "trailHand",
    "leadKnee",
    "trailKnee",
    "leadToes",
    "trailToes",
  ],
  halfKneel: ["trailKnee", "trailToes", "leadFoot"],
  stood: ["leadFoot", "trailFoot"],
};
