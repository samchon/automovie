import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { preparePutDownPlan } from "../put-down/preparePutDownPlan";
import { custodyPutDownPlan } from "./custodyPutDownPlan";

/**
 * Prepare a held prop's placement and release at its requested destination.
 */
export function custodyPreparePutDown(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepare, IAutoMovieMotionError, null> {
  const planned: ReturnType<typeof preparePutDownPlan> = preparePutDownPlan(context);
  if (!planned.success) return planned;
  const value: IAutoMovieMotionHumanAuthoring.IPrepare = custodyPutDownPlan(
    context,
    planned.value,
    AutoMovieMotionHumanDominance.hand(context, context.params.hand),
  );
  return { ...planned, value };
}
