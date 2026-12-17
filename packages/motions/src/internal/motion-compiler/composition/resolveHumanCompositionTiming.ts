import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSummaryTiming,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";

/** Bind a live clock or run the timing law once with overrides in declared phase order. */
export function resolveHumanCompositionTiming<Phase extends string, Alias extends string>(
  context: IAutoMovieMotionHumanActionContext,
  timing: Exclude<IAutoMovieMotionHumanComposition<Phase, Alias>["timing"], IAutoMovieMotionHumanSummaryTiming>,
  binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
): ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Phase, Alias>> {
  if (timing.type !== "sequence") {
    const clock: IAutoMovieMotionHumanPhases<Phase | Alias | "start" | "end"> | undefined =
      binding?.clocks?.[timing.index];
    return clock === undefined
      ? refuseHumanMotion(
          {
            kind: "parameter",
            axis: `clocks[${timing.index}]`,
            value: timing.index,
            reason: "the binding supplies no prepared clock at this index",
            fix: "supply the referenced clock in the binding",
          },
          context.offset,
        )
      : { success: true, value: clock };
  }
  const lengths: IAutoMovieMotionHumanBinding<Phase, Alias>["lengths"] = binding?.lengths;
  const props: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias> = timing.props;
  if (lengths === undefined)
    return prepareAuthoredHumanPhaseSequenceResult(context, props);
  return prepareAuthoredHumanPhaseSequenceResult(context, {
    ...props,
    phases: props.phases.map(
      (
        phase: IAutoMovieMotionHumanPhases.IPhase<Phase>,
      ): IAutoMovieMotionHumanPhases.IPhase<Phase> => {
        if (!Object.hasOwn(lengths, phase.name)) return phase;
        const length: number | undefined = lengths[phase.name];
        return length === undefined ? phase : { ...phase, length };
      },
    ),
  });
}
