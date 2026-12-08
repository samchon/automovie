import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { IBasePhaseKey } from "../phase-clock/IBasePhaseKey";
import { retimeBasePhasePlan } from "../phase-clock/retimeBasePhasePlan";
import type { IHumanPlan } from "./IHumanPlan";
import { prepareHumanPlan } from "./prepareHumanPlan";

/** Fit a monotone clock, mapping every source contact boundary in preparation. */
export function prepareBasePhasePlan(
  plan: IHumanPlan,
  keys: readonly IBasePhaseKey[],
  end: number,
  events: readonly IAutoMovieMotionEvent[],
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(retimeBasePhasePlan(plan, keys, end, events));
}
