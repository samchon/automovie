import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { prepareEnteredPose } from "../entry-support/prepareEnteredPose";
import { planHumanRide } from "../rider-placement/planHumanRide";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { prepareBaseAstrideRide } from "../rider-placement/prepareBaseAstrideRide";
import { prepareBaseSeatRide } from "../action-preparation/prepareBaseSeatRide";

/**
 * Carry the body on something that moves under it: a rider on a saddle, a
 * driver or passenger on a seat, a person standing on a deck, a tread or two
 * horses' backs. The body keeps its place on the site and leans against the
 * site's starts, stops and turns.
 */
export function baseRide(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): IAutoMovieMotionHumanPreparedPart {
  if (props.posture === "astride" && props.feet !== undefined)
    return prepareBaseAstrideRide(context, props, props.feet, (carried) =>
      prepareEnteredPose(context, props.phases.end, carried),
    );
  const plan: IHumanPlan = planHumanRide(context, props);
  return props.posture === "seat"
    ? prepareBaseSeatRide(context, plan)
    : prepareHumanPlan(plan);
}
