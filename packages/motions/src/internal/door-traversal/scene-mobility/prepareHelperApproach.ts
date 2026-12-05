import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanApproach, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { prepareMobilityPlan } from "./prepareMobilityPlan";

/**
 * Prepares a helper's approach through the shared mobility plan.
 */
export function prepareHelperApproach(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
): IAutoMovieMotionHumanPrepared {
  return prepareMobilityPlan(context, approach);
}
