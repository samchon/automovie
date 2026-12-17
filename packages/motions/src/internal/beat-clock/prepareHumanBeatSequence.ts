import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { declareHumanBeatSequence } from "./declareHumanBeatSequence";
import { readHumanBeatTimes } from "./readHumanBeatTimes";

/**
 * Lay out a declared beat sequence on the action clock now.
 *
 * The windows and their beat lengths are the declared ones, and the sequence
 * compiler reads every beat second, so a prepared and a declared sequence are
 * timed in one place. When the source gives fewer beats than asked, the
 * refusal keeps the sequence over the beats it gives.
 */
export function prepareHumanBeatSequence(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPhases.IBeatSequenceSpec,
): IAutoMovieResult<IAutoMovieMotionHumanPhases.IBeatSequence, IAutoMovieMotionError, IAutoMovieMotionHumanPhases.IBeatSequence | null> {
  const lead: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "lead",
    props.lead,
    { kind: "range", minimum: 0, maximum: 1, unit: "" },
  );
  if (!lead.success) return humanValidationFailure(context, lead.errors);
  const whole: ReturnType<typeof lay> = lay(props.count);
  if (whole.success) return whole;
  // The beats the source gives, read once, bound the sequence kept.
  const first: IAutoMovieMotionHumanPhases.IPhase = declareHumanBeatSequence(props)
    .timing.props.phases[0]!;
  if (typeof first.length !== "object" || first.length.type !== "beat")
    return whole;
  const found: ReturnType<typeof readHumanBeatTimes> = readHumanBeatTimes(
    context,
    first.length.source,
    props.count,
  );
  const given: number = found.value?.length ?? 0;
  if (given === 0 || given >= props.count) return whole;
  const kept: ReturnType<typeof lay> = lay(given);
  return kept.success
    ? { success: false, value: kept.value, errors: whole.errors }
    : whole;

  /** The declared sequence of `count` beats, timed by the sequence compiler. */
  function lay(
    count: number,
  ): IAutoMovieResult<IAutoMovieMotionHumanPhases.IBeatSequence, IAutoMovieMotionError, null> {
    const declared: IAutoMovieMotionHumanPhases.IBeatSequenceTiming =
      declareHumanBeatSequence({ ...props, count });
    const timed: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string, string>> =
      prepareAuthoredHumanPhaseSequenceResult(context, declared.timing.props);
    return timed.success
      ? { ...timed, value: { phases: timed.value, windows: declared.windows } }
      : timed;
  }
}
