import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IWalkPoleFrameGoal } from "./IWalkPoleFrameGoal";

/**
 * A carried prop's hands' goals at the walk's posture and its second.
 */
export type IPrepareWalkPoleCarriageWriteCarried = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IWalkPoleFrameGoal[];
