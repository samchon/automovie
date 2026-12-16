import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareBaseSeatedRide } from "../../rider-placement/riding/prepareBaseSeatedRide";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the drivenRide outcome and its realized clock in native diagnostic order. */
export function fitMotionDrivenRide(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["drivenRide"],
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareBaseSeatedRide> = prepareBaseSeatedRide(request.context, request.props);
  const driven: IAutoMovieMotionHumanPreparedPart = request.driven;
  if (!fit.success) {
    if (fit.value === null) return { ...fit, value: null };
    return compose(context, {
      clocks: [fit.value.phases], parts: [fit.value.base],
      tails: [[driven, { ...fit, value: null }]],
    });
  }
  return compose(context, {
    clocks: [request.phases], parts: [{ ...fit, value: fit.value.base }],
    tails: [[driven]], decisive: request.decisive,
  });
}
