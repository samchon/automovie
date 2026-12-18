import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/** A dressing refusal, named by the authored call. */
export function dressingFailure(
  axis: string,
  value: unknown,
  reason: string,
  time?: number,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  return refuseHumanMotion({
    act: "AutoMovieMotionGarmentDressing.prepare",
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "Supply independent material history, overlapping supports and correctly timed cuff passages.",
  }, time);
}
