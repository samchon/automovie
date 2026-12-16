import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareTimedCrabWalk } from "../../floor-support/travel/prepareTimedCrabWalk";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the crabWalk outcome and its realized clock in native diagnostic order. */
export function fitMotionCrabWalk(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["crabWalk"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareTimedCrabWalk> = prepareTimedCrabWalk(context, request.props, request.timing);
  if (!fit.success) return fit;
  return compose(context, {
    clocks: [fit.value.phases], parts: [{ ...fit, value: fit.value.base }], ...cuts,
  });
}
