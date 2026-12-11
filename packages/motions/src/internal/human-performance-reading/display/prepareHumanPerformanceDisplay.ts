import type {
  IAutoMovieResult,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
} from "@automovie/interface";

import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { Show } from "./Show";
import { prepareHumanDisplayBatch } from "./prepareHumanDisplayBatch";
import { prepareHumanDisplayInstants } from "./prepareHumanDisplayInstants";
import { isHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/*
 * What a performance is read by: a person's pose, posture and bones, a prop's
 * frame and the hands that hold it, the placed actions, a person's root on the
 * floor plan, and the refusals for what is missing.
 */
/** Bind display demands to direct performer, prop and bone ordinals. */
export function prepareHumanPerformanceDisplay(
  self: IHumanPerformanceState,
  end: number,
  demand: IAutoMovieMotionHumanPerformance.IDisplayDemand,
  show: (subject: string) => Show | undefined,
): IAutoMovieResult<
  IAutoMovieMotionHumanPerformance.IDisplayReader,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance.IDisplayReader | null
> {
  try {
    const errors: IAutoMovieMotionError[] = [];
    const read: ReturnType<typeof prepareHumanDisplayBatch> =
      prepareHumanDisplayBatch(self, end, demand, show, (refusal): void => {
        errors.push(toHumanMotionError(refusal));
      });
    if (errors.length !== 0 && !read.hasDisplay)
      return { success: false, value: null, errors };
    const value: IAutoMovieMotionHumanPerformance.IDisplayReader =
      demand.instants === undefined ? read : prepareHumanDisplayInstants(read, demand.instants);
    return errors.length === 0 ? { success: true, value } : { success: false, value, errors };
  } catch (error) {
    if (!(isHumanMotionAbort(error))) throw error;
    return { success: false, value: null, errors: [toHumanMotionError(error)] };
  }
}
