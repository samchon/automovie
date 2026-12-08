import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPreparedPostureClosed } from "../prepared-track-sampling/IPreparedPostureClosed";

/**
 * What the tracks of a motion show at a second.
 */
export interface IHumanEvaluated {
  /** The posture. */
  posture: IAutoMovieMotionHumanPosture;

  /** The goals closed under it, in the tracks' order. */
  closed: readonly IPreparedPostureClosed[];
}
