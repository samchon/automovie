import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { prepareHumanSupportedAction } from "../../base/prepareHumanSupportedAction";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IMotionLocomotion } from "./IMotionLocomotion";
import { compileMotionLocomotion } from "./compileMotionLocomotion";

/** Bind a single fixed phase to the fitted foot schedule before preparing dependent actions. */
export const compileClockedLocomotion = <Phase extends string, Alias extends string = never>(
  phase: Phase,
  names: NonNullable<IAutoMovieMotionHumanPhases.ISequence<Phase, Alias>["names"]>,
) => {
  const fit: ReturnType<typeof compileMotionLocomotion> = compileMotionLocomotion();
  type Clock = IAutoMovieMotionHumanPhases<Phase | Alias | "start" | "end">;
  type Result = ReturnType<typeof prepareHumanSupportedAction>;
  return (
    context: IAutoMovieMotionHumanActionContext,
    route: IAutoMovieMotionHumanStep.IMeasureLocomote,
    next: (base: IAutoMovieMotionHumanPreparedPart, phases: Clock) => Result,
  ): Result => {
    const locomotion: IMotionLocomotion = fit(context, route);
    const walk: IMotionLocomotion["walk"] = locomotion.walk;
    if (walk.value === null) return noHumanMotionValue(walk);
    const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Phase, Alias>> =
      prepareAuthoredHumanPhaseSequenceResult<Phase, Alias>(context, {
        phases: [
          { name: phase, length: walk.value.end, fixed: true, event: false },
        ],
        names,
      });
    if (!clock.success) return {
      ...clock,
      errors: walk.success ? clock.errors : [...walk.errors, ...clock.errors],
      warnings: [...(walk.warnings ?? []), ...(clock.warnings ?? [])],
    };
    const phases: Clock = clock.value;
    const support: ReturnType<typeof locomotion.place> = withContactWarnings(
      locomotion.place({ phases, start: "start", end: "end" }),
      walk,
      clock,
    );
    return prepareHumanSupportedAction(context, phases, support, (
      base: IAutoMovieMotionHumanPreparedPart,
    ): Result => next(base, phases));
  };
};
