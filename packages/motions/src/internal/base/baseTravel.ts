import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { expectHumanBase } from "../entry-support/expectHumanBase";
import { planHumanTravel } from "../locomotion/planHumanTravel";

/**
 * Walk or run a route between two instants of the act: standing still at the
 * entry until `from`, stepping from `from`, and at rest on the arrival frame
 * from the route's end to the phases' end.
 */
export function baseTravel<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ITravel<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "standing");
  return prepareHumanPlan(planHumanTravel(context, props));
}
