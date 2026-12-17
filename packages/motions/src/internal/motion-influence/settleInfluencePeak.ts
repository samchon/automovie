import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanQuantitySettled } from "../seeded-variation/IHumanQuantitySettled";
import { settleHumanQuantity } from "../seeded-variation/settleHumanQuantity";

/** The weight an influence holds: as given, whole when absent, or as strong as the performer's fault shows. */
export function settleInfluencePeak(
  peak: IAutoMovieMotionPhases.IInfluence["peak"],
  context: IAutoMovieMotionHumanActionContext | undefined,
): IAutoMovieResult<IHumanQuantitySettled, IAutoMovieMotionError, null> {
  if (peak === undefined || typeof peak === "number")
    return { success: true, value: { value: peak ?? 1, uses: [] } };
  return context === undefined
    ? refuseHumanMotion({
        kind: "participant",
        axis: "peak",
        value: peak.key,
        reason: "a fault shows by its performer's skill, and this clock has no performer",
        fix: "read the influence on a performer's phases, or give the peak as a number",
      })
    : settleHumanQuantity(context, "peak", peak);
}
