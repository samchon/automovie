import { AutoMovieEngineMotionCycle, type IAutoMovieEngineKernelError } from "@automovie/engine";
import type { IAutoMovieMotionCycle } from "@automovie/interface";

import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";

/** Put prepared footfalls on the authored film clock. */
export function prepareStride(
  stride: Omit<IAutoMovieMotionCycle.ITime, "name" | "footfalls">,
  gait: AutoMovieEngineMotionCycle.IMetachronal,
): AutoMovieMotionInvertebrate.IStrideResult {
  const feet: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
    AutoMovieEngineMotionCycle.metachronal(gait);
  const errors: IAutoMovieEngineKernelError<AutoMovieMotionInvertebrate.StrideRefusal>[] =
    feet.success ? [] : [...feet.errors];
  if (stride.frequency <= 0)
    errors.push(timingError("frequency", "frequency", stride.frequency, 0, "Hz"));
  if (stride.end !== undefined && stride.end <= stride.start)
    errors.push(timingError("clock", "end", stride.end, stride.start, "s"));
  const advice = feet.warnings === undefined ? {} : { warnings: feet.warnings };
  if (!feet.success || errors.length > 0) return { success: false, value: null, errors, ...advice };
  if (feet.value === null) throw new Error("Successful gait preparation returned no footfalls");
  return {
    success: true,
    value: AutoMovieEngineMotionCycle.prepareFromTime({
      ...stride,
      name: "stride",
      footfalls: feet.value,
    }),
    ...advice,
  };
}

function timingError(
  cause: "clock" | "frequency",
  axis: "end" | "frequency",
  value: number,
  minimum: number,
  unit: "s" | "Hz",
): IAutoMovieEngineKernelError<"clock" | "frequency"> {
  const expected = `a value greater than ${minimum} ${unit}`;
  return {
    domain: "constraint",
    kind: cause === "clock" ? "temporal" : "range",
    severity: "error",
    cause,
    axis,
    path: `$input.${axis}`,
    value,
    expected,
    reason: `The stride ${axis} is ${value} ${unit} and needs ${expected}.`,
    feasible: { kind: "range", minimum, maximum: null, open: "minimum", unit },
    fix: `Set ${axis} to ${expected}.`,
  };
}
