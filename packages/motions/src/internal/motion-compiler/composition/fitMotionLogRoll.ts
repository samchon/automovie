import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareBaseLogRoll } from "../../floor-support/travel/prepareBaseLogRoll";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { prepareHumanBaseSummary } from "../../part-composition/prepareHumanBaseSummary";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the logRoll outcome and its realized clock in native diagnostic order. */
export function fitMotionLogRoll(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["logRoll"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareBaseLogRoll> = prepareBaseLogRoll(
    context,
    request,
  );
  if (fit.value === null) return noHumanMotionValue(fit);
  if (!fit.success)
    return prepareHumanBaseSummary(context, {
      summaries: [{ end: fit.value.phases.end, events: (): [] => [] }],
      parts: [{ ...fit, value: fit.value.base }],
    });
  return compose(context, {
    clocks: [fit.value.phases],
    parts: [{ ...fit, value: fit.value.base }],
    tails: [[fit.value.part]],
    ...cuts,
  });
}
