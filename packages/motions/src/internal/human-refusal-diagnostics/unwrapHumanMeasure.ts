import type { IAutoMovieMotionHumanMeasureFailure } from "@automovie/interface";

import type { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Return an admitted measurement or blame the template input using it. */
export function unwrapHumanMeasure<Result extends { success: true }>(
  result: Result | IAutoMovieMotionHumanMeasureFailure,
  axis: string | undefined,
  Refusal: typeof AutoMovieMotionHumanRefusal,
): Result {
  if (result.success) return result;
  throw new Refusal({
    kind: result.kind,
    axis: axis ?? result.axis,
    value: result.value,
    feasible: result.feasible,
    reason: result.reason,
    fix: result.fix,
  });
}
