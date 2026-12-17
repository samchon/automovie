import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/**
 * Run a prepared composition on a sequence whose phases or movement lengths
 * depend on this occurrence. Admit the clock before demanding any operands.
 * Earlier findings precede the clock's and the composition's findings.
 */
export function compileMotionSequence<Phase extends string, Alias extends string = never>(
  compose: IHumanCompositionPlan<Phase, Alias>["prepare"],
): (
  context: IAutoMovieMotionHumanActionContext,
  sequence: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias>,
  bind: (clock: IAutoMovieMotionHumanPhases<Phase | Alias | "start" | "end">) =>
    Omit<IAutoMovieMotionHumanBinding<Phase, Alias>, "clocks" | "summaries" | "lengths">,
  prior?: Pick<IAutoMovieResult<unknown, IAutoMovieMotionError>, "warnings">,
) => ReturnType<typeof compose> {
  return (
    context: IAutoMovieMotionHumanActionContext,
    sequence: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias>,
    bind: (clock: IAutoMovieMotionHumanPhases<Phase | Alias | "start" | "end">) =>
      Omit<IAutoMovieMotionHumanBinding<Phase, Alias>, "clocks" | "summaries" | "lengths">,
    prior?: Pick<IAutoMovieResult<unknown, IAutoMovieMotionError>, "warnings">,
  ): ReturnType<typeof compose> => {
    const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Phase, Alias>> =
      prepareAuthoredHumanPhaseSequenceResult(context, sequence);
    if (!clock.success) return withContactWarnings(clock, prior);
    return withContactWarnings(
      compose(context, {
        ...bind(clock.value),
        clocks: [clock.value],
      }),
      prior,
      clock,
    );
  };
}
