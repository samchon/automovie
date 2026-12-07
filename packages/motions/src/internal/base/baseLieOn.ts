import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { motionHumanLieOn } from "../floor-support/recovery/motionHumanLieOn";

/**
 * Moves the body between a raised support's edge seat and lying on its face.
 */
export function baseLieOn<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ILieOn<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(motionHumanLieOn(context, props));
}
