import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/**
 * Time a part that already has a playable interval in seconds.
 *
 * A clock refusal follows the part in the diagnostic tail. Neither a
 * refused part nor a refused clock can request the completion cue or cuts.
 */
export function compileMotionPhase(
  phase: string,
  compose: IHumanCompositionPlan<string, never>["prepare"],
): (
  context: IAutoMovieMotionHumanActionContext,
  base: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError>,
  end: number,
  binding: Pick<IAutoMovieMotionHumanBinding, "family" | "decisive" | "interrupts">,
) => ReturnType<typeof compose> {
  function events(): [] {
    return [];
  }
  return (
    context: IAutoMovieMotionHumanActionContext,
    base: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError>,
    end: number,
    binding: Pick<IAutoMovieMotionHumanBinding, "family" | "decisive" | "interrupts">,
  ): ReturnType<typeof compose> => {
    const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
      prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: [{ name: phase, length: end, fixed: true, event: false }],
      });
    if (!clock.success) return compose(context, {
      family: binding.family,
      summaries: [{ end, events }],
      parts: [base],
      tails: [[clock]],
    });
    const part: typeof base = clock.warnings?.length
      ? { ...base, warnings: [...(base.warnings ?? []), ...clock.warnings] }
      : base;
    const { end: duration, uses }: typeof clock.value = clock.value;
    return compose(context, {
      family: binding.family,
      summaries: [{ end: duration, events, ...(uses && { uses }) }],
      parts: [part],
      tails: [[]],
      ...(base.success && { decisive: binding.decisive, interrupts: binding.interrupts }),
    });
  };
}
