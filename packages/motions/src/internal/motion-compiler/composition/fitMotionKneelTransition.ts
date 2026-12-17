import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareKneelTransitionPart } from "../../floor-support/kneeling/prepareKneelTransitionPart";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the kneelTransition outcome and its realized clock in native diagnostic order. */
export function fitMotionKneelTransition(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["kneelTransition"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareKneelTransitionPart> = prepareKneelTransitionPart(
    context,
    request,
  );
  if (fit.value === null) return noHumanMotionValue(fit);
  const { phases, base, decisive, yields }: typeof fit.value = fit.value;
  return compose(context, {
    clocks: [phases], parts: [{ ...fit, value: base }],
    ...(fit.success
      ? { ...cuts, ...(decisive !== undefined && { decisive }) }
      : yields === undefined ? {} : { yields }),
  });
}
