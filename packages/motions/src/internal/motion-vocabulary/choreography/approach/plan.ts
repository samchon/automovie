import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanApproach, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { planWalkApproach } from "../../../locomotion/planWalkApproach";

export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
): IAutoMovieMotionHumanActionPlan {
  return planWalkApproach(context);
}
