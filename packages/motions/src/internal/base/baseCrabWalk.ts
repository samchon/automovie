import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { planHumanCrabWalk } from "../floor-support/travel/planHumanCrabWalk";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";

/**
 * Crawls chest-up with opposite hands and feet stepping together.
 */
export function baseCrabWalk<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ICrabWalk<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(planHumanCrabWalk(context, props));
}
