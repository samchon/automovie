import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ILap } from "./ILap";

/**
 * The sit's posture on the lap: the posture, its second, the lap there and the
 * height correction.
 */
export type Placed = (
  source: IAutoMovieMotionHumanPosture,
  t: number,
  current: ILap,
  correction: number,
) => IAutoMovieMotionHumanPosture;
