import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { planHumanGait } from "../gait-admission/planHumanGait";
import { GAIT_YIELDS } from "./GAIT_YIELDS";
import { walkCuts } from "./walkCuts";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * A walk in a gait of its own, under a name: the walk's cuts and yields,
 * planned by its stepping plan.
 */
export function prepareHumanGaitStyled<P extends IAutoMovieMotionHumanGait.IParams>(
  name: string,
  gait: (
    context: IAutoMovieMotionHumanActionContext<P>,
  ) => IAutoMovieMotionHumanWalkGait,
): IAutoMovieMotionHumanActionLaw<P> {
  return {
    name,
    family: "walk",
    interrupts: walkCuts,
    yields: GAIT_YIELDS,
    plan: (
      context: IAutoMovieMotionHumanActionContext<P>,
    ): IAutoMovieMotionHumanActionPlan => {
      const planned = planHumanGait(context, { gait: gait(context) });
      for (const warning of planned.warnings ?? []) context.notice?.(warning);
      return requireHumanValidation(planned);
    },
  };
}
