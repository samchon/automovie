import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { motionHumanGetUp } from "../floor-support/recovery/motionHumanGetUp";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";

/**
 * A transition from the floor to standing: the body rises from lying,
 * kneeling or crouched through stances at the act's instants and stands at
 * the act's end.
 */
export function baseGetUp<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IGetUp<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(motionHumanGetUp(context, props));
}
