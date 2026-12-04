import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanRun,
} from "@automovie/interface";

import { planHumanGait } from "../../internal/gait-admission/planHumanGait";
import { runGait } from "../../internal/gait-admission/runGait";

/*
 * Prepares a run to a world floor point, at `jog`, `run` or `sprint`.
 *
 * The default is `run`. Speed follows the selected Froude number and the
 * body's hip height. Between foot plants the run has a flight phase. The
 * shared gait owner's skill and seed change free timing and preserve the
 * authored destination and named footfall cut boundaries.
 *
 * @param context The occurrence, its entry and the run parameters.
 * @returns The run with its foot events, contact windows and posture.
 */
export function planRun(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRun.IParams>,
): IAutoMovieMotionHumanActionPlan {
  return planHumanGait(context, {
    gait: runGait(context.params.pace ?? "run"),
  });
}
