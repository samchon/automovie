import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { preparePutDownPlan } from "../put-down/preparePutDownPlan";
import { custodyPutDownPlan } from "./custodyPutDownPlan";

/**
 * Prepare a held prop's placement and release at its requested destination.
 */
export function custodyPreparePutDown(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  return custodyPutDownPlan(
    context,
    preparePutDownPlan(context),
    AutoMovieMotionHumanDominance.hand(context, context.params.hand),
  );
}
