import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { readHumanActionPlan } from "../../action-preparation/readHumanActionPlan";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { prepareHumanBaseOnly } from "../../part-composition/prepareHumanBaseOnly";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";

/**
 * Admit a fixed interval before placing an action on it.
 *
 * A refused clock must never settle the plan. A playable placement refusal
 * retains its own warnings after the planner's and the clock's.
 */
export function compileClockedPlacement(phase: string): (
  context: IAutoMovieMotionHumanActionContext,
  plan: IAutoMovieMotionHumanActionPlan,
  binding: Pick<IAutoMovieMotionHumanBinding, "family" | "decisive" | "interrupts" | "yields">,
  prior?: Pick<IAutoMovieResult<unknown, IAutoMovieMotionError>, "warnings">,
) => ReturnType<typeof prepareHumanBaseOnly> {
  return (
    context: IAutoMovieMotionHumanActionContext,
    plan: IAutoMovieMotionHumanActionPlan,
    binding: Pick<IAutoMovieMotionHumanBinding, "family" | "decisive" | "interrupts" | "yields">,
    prior?: Pick<IAutoMovieResult<unknown, IAutoMovieMotionError>, "warnings">,
  ): ReturnType<typeof prepareHumanBaseOnly> => {
    const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
      prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: [{ name: phase, length: plan.end, fixed: true, event: false }],
      });
    if (!clock.success) return withContactWarnings(clock, prior);
    const placed: ReturnType<typeof readHumanActionPlan> = readHumanActionPlan(
      plan,
      context,
    );
    if (placed.value === null)
      return withContactWarnings(noHumanMotionValue(placed), prior, clock);
    return withContactWarnings(prepareHumanBaseOnly(context, {
      clocks: [clock.value],
      parts: [{ ...placed, value: prepareHumanPlan(placed.value) }],
      family: binding.family,
      yields: plan.yields ?? binding.yields,
      ...(placed.success && { decisive: binding.decisive, interrupts: binding.interrupts }),
    }), prior, clock);
  };
}
