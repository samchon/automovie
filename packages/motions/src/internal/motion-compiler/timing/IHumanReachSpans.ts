import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import type { IMotionSpan } from "./IMotionSpan";

/** The least times between a limb's named instants. */
export interface IHumanReachSpans {
  /** Each movement, and each order the stages state. */
  spans: readonly IMotionSpan[];

  /** The variation reads that sized them. */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}
