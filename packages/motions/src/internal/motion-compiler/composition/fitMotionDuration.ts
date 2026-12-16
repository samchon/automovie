import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/**
 * Time a fitted interval once, including a playable prefix on refusal.
 *
 * Findings follow the fit, clock and assembly in that order. Only an
 * admitted clock can demand placement, cuts or the action's event policy.
 */
export function fitMotionDuration<Value extends object>(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  phase: string,
  fit: IAutoMovieResult<Value, IAutoMovieMotionError, Value | null>,
  duration: (value: Value) => number | undefined,
  bind: (value: Value) => IFittedStepBinding,
  events: "clock" | "part" = "clock",
): ReturnType<typeof compose> {
  if (fit.value === null) return noHumanMotionValue(fit);
  const length: number | undefined = duration(fit.value);
  if (length === undefined) return noHumanMotionValue(fit);
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [{ name: phase, length, fixed: true, event: false }],
    });
  if (!clock.success) return withContactWarnings({
    ...clock, errors: fit.success ? clock.errors : [...fit.errors, ...clock.errors],
  }, fit);
  const { base, ...options }: IFittedStepBinding = bind(fit.value);
  return withContactWarnings(compose(context, {
    clocks: [events === "part" ? { ...clock.value, events: (): [] => [] } : clock.value],
    parts: [fit.success ? base : { success: false, value: base, errors: fit.errors }],
    ...options,
  }), fit, clock);
}
