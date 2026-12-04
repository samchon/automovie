import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import type { IBasePhaseKey } from "../phase-clock/IBasePhaseKey";
import { retimeBasePhasePlan } from "../phase-clock/retimeBasePhasePlan";

/** Fit a monotone clock, mapping every source contact boundary in preparation. */
export function prepareBasePhasePlan(
  plan: IHumanPlan,
  keys: readonly IBasePhaseKey[],
  end: number,
  events: readonly IAutoMovieMotionEvent[],
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(retimeBasePhasePlan(plan, keys, end, events));
}
