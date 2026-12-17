import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSummaryTiming,
} from "@automovie/interface";

import { prepareAgreedHumanPhases } from "../../authored-motion-timing/prepareAgreedHumanPhases";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";

/** Bind a live clock or run the timing law once with overrides in declared phase order. */
export function resolveHumanCompositionTiming<Phase extends string, Alias extends string>(
  context: IAutoMovieMotionHumanActionContext,
  timing: Exclude<IAutoMovieMotionHumanComposition<Phase, Alias>["timing"], IAutoMovieMotionHumanSummaryTiming>,
  binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
): ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Phase, Alias>> {
  if (timing.type === "agreed")
    return prepareAgreedHumanPhases(
      context,
      timing,
      override(timing.roles[timing.role]!.props, binding?.lengths),
      binding?.partners ?? [],
    );
  if (timing.type === "sequence")
    return prepareAuthoredHumanPhaseSequenceResult(
      context,
      override(timing.props, binding?.lengths),
    );
  if (timing.type === "input") {
    const declared: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias> | undefined =
      binding?.timing;
    return declared === undefined
      ? refuseHumanMotion(
          {
            kind: "parameter",
            axis: "timing",
            value: undefined,
            reason: "the composition takes its clock from the occurrence, which declares none",
            fix: "supply the phases as the binding's timing",
          },
          context.offset,
        )
      : prepareAuthoredHumanPhaseSequenceResult(
          context,
          override(declared, binding?.lengths),
        );
  }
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

function override<Phase extends string, Alias extends string>(
  props: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias>,
  lengths: IAutoMovieMotionHumanBinding<Phase, Alias>["lengths"],
): IAutoMovieMotionHumanPhases.ISequence<Phase, Alias> {
  if (lengths === undefined) return props;
  return {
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
  };
}
