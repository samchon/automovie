import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { planWalkResult } from "./planWalkResult";

/** Read a complete floor walk for strict action-law callers. */
export function planWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>,
): IAutoMovieMotionHumanActionPlan {
  const planned: ReturnType<typeof planWalkResult> = planWalkResult(context);
  for (const warning of planned.warnings ?? []) context.notice?.(warning);
  return requireHumanValidation(planned);
}
