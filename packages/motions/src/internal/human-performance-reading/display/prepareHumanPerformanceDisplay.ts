import type {
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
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
):
  | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionHumanPerformance.IDisplayReader>
  | IAutoMovieMotionHumanMeasureFailure {
  try {
    const read: IAutoMovieMotionHumanPerformance.IDisplayReader =
      prepareHumanDisplayBatch(self, end, demand, show);
    return {
      success: true,
      value:
        demand.instants === undefined
          ? read
          : prepareHumanDisplayInstants(read, demand.instants),
    };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix }: IAutoMovieMotionHumanRefusal = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
