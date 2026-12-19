import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSummaryTiming,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareAgreedHumanPhases } from "../../authored-motion-timing/prepareAgreedHumanPhases";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IHumanOperationScope } from "../timing/IHumanOperationScope";

/**
 * Bind a live clock or run the timing law once with overrides in declared phase order.
 *
 * @param takeoff The takeoff each timed flight is layered over.
 */
export function resolveHumanCompositionTiming<Phase extends string, Alias extends string>(
  context: IAutoMovieMotionHumanActionContext,
  timing: Exclude<IAutoMovieMotionHumanComposition<Phase, Alias>["timing"], IAutoMovieMotionHumanSummaryTiming>,
  binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
  takeoff?: IHumanOperationScope["takeoff"],
): ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Phase, Alias>> {
  if (timing.type === "agreed")
    return prepareAgreedHumanPhases(
      context,
      timing,
      override(timing.roles[timing.role]!.props, binding?.lengths),
      binding?.partners ?? [],
    );
  if (timing.type === "sequence")
    return locate(
      "timing.props",
      prepareAuthoredHumanPhaseSequenceResult(
        context,
        override(timing.props, binding?.lengths),
        undefined,
        takeoff,
      ),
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
      : locate(
          "timing",
          prepareAuthoredHumanPhaseSequenceResult(
            context,
            override(declared, binding?.lengths),
            undefined,
            takeoff,
          ),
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

/**
 * Address a declared clock's findings where the composition or binding holds
 * it, as `findHumanCompositionIssues` addresses its names. The axis stays the
 * clock's own.
 */
function locate<Value>(
  at: string,
  result: IAutoMovieResult<Value, IAutoMovieMotionError, null>,
): IAutoMovieResult<Value, IAutoMovieMotionError, null> {
  const moved = (
    errors: readonly IAutoMovieMotionError[],
  ): IAutoMovieMotionError[] =>
    errors.map((error: IAutoMovieMotionError): IAutoMovieMotionError => ({
      ...error,
      path: `${at}.${error.path}`,
    }));
  const warnings: Pick<typeof result, "warnings"> =
    result.warnings === undefined ? {} : { warnings: moved(result.warnings) };
  return result.success
    ? { ...result, ...warnings }
    : { ...result, ...warnings, errors: moved(result.errors) };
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
