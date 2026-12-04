import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

import type { IHumanKnotTimingLimit } from "../../internal/posture-curves/IHumanKnotTimingLimit";

/*
 * The rate limits a path is timed under.
 */
export interface IHumanTraceLimits {
  /*
   * The limits.
   */
  limit: IHumanKnotTimingLimit;

  /*
   * The defaults they were read from.
   */
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
}
