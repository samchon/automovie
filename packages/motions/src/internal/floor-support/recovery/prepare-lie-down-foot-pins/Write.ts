import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { Bones } from "./Bones";

/**
 * Place the actual landed root and its two foot goals.
 */
export type Write = (
  posture: IAutoMovieMotionHumanPosture,
  bones: Bones,
) => IAutoMovieMotionHumanPosture;
