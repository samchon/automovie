import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { motionHumanLieDown } from "../floor-support/recovery/motionHumanLieDown";

/**
 * A transition onto the floor: the body goes down from standing, kneeling or
 * crouched over the hands through floor postures at the act's instants, and
 * lies or sits in the last one to the act's end.
 */
export function baseLieDown<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ILieDown<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(motionHumanLieDown(context, props));
}
