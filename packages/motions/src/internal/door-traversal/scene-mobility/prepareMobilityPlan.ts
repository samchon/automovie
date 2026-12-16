import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import { compileMobilityPlan } from "./compileMobilityPlan";

/**
 * Keep each mobility plan's clock, events and contacts in its prepared body.
 * The law's yields are read only when the placed plan names none.
 */
export function prepareMobilityPlan<P extends object>(
  context: IAutoMovieMotionHumanActionContext<P>,
  action: Pick<IAutoMovieMotionHumanActionLaw<P>, "interrupts" | "yields">,
  result: IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, IAutoMovieMotionHumanActionPlan | null>,
): ReturnType<typeof compileMobilityPlan> {
  return compileMobilityPlan(context, result, action);
}
