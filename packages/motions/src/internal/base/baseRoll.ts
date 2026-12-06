import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { planHumanRoll } from "../floor-support/travel/planHumanRoll";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";

/**
 * Rolls forward or backward on the floor and returns to standing.
 */
export function baseRoll<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRoll<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(planHumanRoll(context, props));
}
