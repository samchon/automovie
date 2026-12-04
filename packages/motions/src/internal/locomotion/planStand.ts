import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STAND_SECONDS } from "./STAND_SECONDS";
import { prepareStand } from "../../compose/locomotion/prepareStand";

/*
 * Plan a stand.
 * Parameter context: The action's context.
 * Parameter side: The side of the law that stands on this body, whose frame the
 * side-to-side sway is signed in: a left side's sway mirrors a right
 * side's. The right when absent, as for a stand acting with no side.
 * Returns: The plan.
 * When the seconds are not positive or the sway is
 * negative.
 */
export function planStand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
  side: AutoMovieHumanSide = "right",
): IAutoMovieMotionHumanActionPlan {
  const duration: number = context.params.hold ?? STAND_SECONDS;
  AutoMovieMotionHumanRefusal.Bound.above("hold", duration, 0, "s");
  return prepareStand(context, side)(duration);
}
