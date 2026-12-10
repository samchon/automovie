import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieValidation,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { Show } from "./Show";
import { prepareHumanDisplayBatch } from "./prepareHumanDisplayBatch";
import { prepareHumanDisplayInstants } from "./prepareHumanDisplayInstants";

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
): IAutoMovieValidation<IAutoMovieMotionHumanPerformance.IDisplayReader, IAutoMovieMotionError> {
  try {
    const errors: IAutoMovieMotionError[] = [];
    const read: IAutoMovieMotionHumanPerformance.IDisplayReader =
      prepareHumanDisplayBatch(self, end, demand, show, (refusal): void => {
        errors.push(toHumanMotionError(refusal));
      });
    if (errors.length !== 0) return { success: false, errors };
    return {
      success: true,
      data:
        demand.instants === undefined
          ? read
          : prepareHumanDisplayInstants(read, demand.instants),
    };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    return { success: false, errors: [toHumanMotionError(error)] };
  }
}
