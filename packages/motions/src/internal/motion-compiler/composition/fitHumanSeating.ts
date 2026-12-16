import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import { basePrepareSeating } from "../../base/basePrepareSeating";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** The everyday seat owns its events. Transition seats retain their clock and earlier fit findings. */
export function fitHumanSeating(
  transition: boolean,
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IAutoMovieMotionHumanSit.IParams,
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof basePrepareSeating> = basePrepareSeating(context, request, undefined);
  if (fit.value === null) return noHumanMotionValue(fit);
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"sit">> =
    prepareAuthoredHumanPhaseSequenceResult<"sit">(context, {
      phases: [{ name: "sit", length: fit.value.end, fixed: true, event: false }],
    });
  if (!clock.success) return withContactWarnings({
    ...clock, errors: fit.success ? clock.errors : [...fit.errors, ...clock.errors],
  }, fit);
  const placed: ReturnType<typeof compose> = compose(context, {
    clocks: [transition ? clock.value : { ...clock.value, events: (): [] => [] }],
    parts: [{ ...fit, value: fit.value.part, ...(transition && { warnings: [] }) }],
    ...(transition && !fit.success ? { yields: cuts.yields } : cuts),
    ...(fit.success && fit.value.decisive !== undefined && { decisive: fit.value.decisive }),
  });
  return transition ? withContactWarnings(placed, fit, clock) : withContactWarnings(placed, clock);
}
