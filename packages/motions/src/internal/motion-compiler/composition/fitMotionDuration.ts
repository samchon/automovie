import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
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
): ReturnType<typeof compose> {
  if (fit.value === null) return noHumanMotionValue(fit);
  const length: number | undefined = duration(fit.value);
  if (length === undefined) {
    if (!fit.success) return noHumanMotionValue(fit);
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter", performer: context.subject, axis: "end", value: length,
      reason: `The fitted phase "${phase}" has no end to place on the action clock.`,
      fix: "Supply a timed interval for the fitted movement.",
    }, context.offset), fit);
  }
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [{ name: phase, length, fixed: true, event: false }],
    });
  if (!clock.success) return withContactWarnings({
    ...clock, errors: fit.success ? clock.errors : [...fit.errors, ...clock.errors],
  }, fit);
  // The only phase is silent and has no alias. Its native clock already
  // leaves event publication to the part.
  const { base, ...options }: IFittedStepBinding = bind(fit.value);
  const result: ReturnType<typeof compose> = compose(context, {
    clocks: [clock.value],
    parts: [
      fit.success ? base : { success: false, value: base, errors: fit.errors },
    ],
    ...options,
  });
  const warnings: typeof fit.warnings = fit.warnings;
  return warnings?.length || clock.warnings?.length
    ? withContactWarnings(result, { warnings }, clock)
    : result;
}
