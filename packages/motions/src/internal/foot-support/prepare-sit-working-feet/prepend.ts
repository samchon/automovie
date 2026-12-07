import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import { mapHumanActionPlan } from "../../action-preparation/mapHumanActionPlan";
import { join as prepareSitWorkingFeetJoin } from "./join";

/**
 * Prepend the working feet's steps while preserving the descent's relative
 * times.
 * Parameter prefix: The two steps onto the final deck footprints.
 * Parameter lowering: The original sit descent and its seat-contact windows.
 * Returns: The two phases in one sit plan.
 */
export function prepend(
  prefix: IAutoMovieMotionHumanActionPlan,
  lowering: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  return mapHumanActionPlan(lowering, (source) =>
    prepareSitWorkingFeetJoin(prefix, source),
  );
}
