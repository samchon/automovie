import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanAidWalk, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { HumanAidWalk } from "../../mobility-aids/support-steps/HumanAidWalk";

import { prepareMobilityPlan } from "./prepareMobilityPlan";

export function prepareAidWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAidWalk>,
): IAutoMovieMotionHumanPrepared {
  return prepareMobilityPlan(context, HumanAidWalk);
}
