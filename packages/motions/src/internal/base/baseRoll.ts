import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { planHumanRoll } from "../floor-support/travel/planHumanRoll";

/**
 * Rolls forward or backward on the floor and returns to standing.
 */
export function baseRoll<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRoll<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(planHumanRoll(context, props));
}
