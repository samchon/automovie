import { AutoMovieEngineMotionCycle } from "@automovie/engine";

import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";

/** Put prepared footfalls on the authored film clock. */
export function prepareStride(
  stride: AutoMovieMotionInvertebrate.IStride,
  gait: AutoMovieEngineMotionCycle.IMetachronal,
): AutoMovieMotionInvertebrate.IStrideResult {
  const feet: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
    AutoMovieEngineMotionCycle.metachronal(gait);
  if (!feet.success) return feet;
  return {
    success: true,
    value: AutoMovieEngineMotionCycle.prepareFromTime({
      start: stride.start,
      end: stride.end,
      frequency: stride.frequency,
      name: "stride",
      footfalls: feet.value,
    }),
  };
}
