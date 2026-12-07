import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { SupportHelperRead } from "./SupportHelperRead";

/**
 * A support interval at a second.
 */
export type SupportPlanInterval = (
  t: number,
  follow: SupportHelperRead | undefined,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture;
