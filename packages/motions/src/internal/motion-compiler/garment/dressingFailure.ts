import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseMotion } from "../diagnostics/refuseMotion";

/** A dressing refusal, named by the authored call. */
export function dressingFailure(
  axis: string,
  value: unknown,
  reason: string,
  time?: number,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  return refuseMotion({
    act: "AutoMovieMotionGarmentDressing.prepare",
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "Supply independent material history, overlapping supports and correctly timed cuff passages.",
  }, time);
}
