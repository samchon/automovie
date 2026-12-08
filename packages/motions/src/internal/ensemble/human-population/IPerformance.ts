import type { IAutoMoviePose } from "@automovie/interface";

import type { ISegment as IHumanPopulationSegment } from "./ISegment";

/**
 * What a take reads of the performance: its segments and displayed poses.
 */
export interface IPerformance {
  /**
   * The template's placed actions, in placement order.
   */
  segments(subject: string): readonly IHumanPopulationSegment[];

  /**
   * Prepare the subject's displayed pose, read by a film second.
   */
  pose(subject: string): (t: number) => IAutoMoviePose;
}
