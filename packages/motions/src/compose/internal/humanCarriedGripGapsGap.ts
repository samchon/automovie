import type { IAutoMovieMotionHumanCarriedCouplingPose } from "@automovie/interface";

import type { HumanCarriedGripGapsBones } from "./HumanCarriedGripGapsBones";

/*
 * The current gap for one bearing arm at a known surface.
 */
export type HumanCarriedGripGapsGap = (
  bones: HumanCarriedGripGapsBones,
  place: IAutoMovieMotionHumanCarriedCouplingPose.IHold,
) => number;
