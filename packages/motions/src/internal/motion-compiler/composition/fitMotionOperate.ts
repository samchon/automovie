import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareGripOperate } from "../../grip/prepareGripOperate";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the operate result and its own clock to the admitted publication path. */
export function fitMotionOperate(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["operate"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareGripOperate> = prepareGripOperate(context, request);
  if (fit.value === null) return noHumanMotionValue(fit);
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"operate">> =
    prepareAuthoredHumanPhaseSequenceResult<"operate">(context, {
      phases: [{ name: "operate", length: fit.value.end, fixed: true, event: false }],
    });
  const warnings: readonly IAutoMovieMotionError[] = [...(fit.warnings ?? []), ...(clock.warnings ?? [])];
  if (!clock.success) return {
    ...clock, errors: [...(fit.success ? [] : fit.errors), ...clock.errors], warnings,
  };
  return compose(context, {
    clocks: [clock.value], parts: [{ ...fit, warnings }], ...cuts,
    ...(fit.value.decisive === undefined ? {} : { decisive: fit.value.decisive }),
  });
}
