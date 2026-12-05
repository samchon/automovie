import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanApproach, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { prepareMobilityPlan } from "./prepareMobilityPlan";

export function prepareHelperApproach(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
): IAutoMovieMotionHumanPrepared {
  return prepareMobilityPlan(context, approach);
}
