import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { walkCuts } from "../locomotion/walkCuts";
import { prepareApproach } from "./prepareApproach";

/** Prepare the route and contacts to the authored approach gap. */
export function prepareHumanApproachAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  return prepareApproach(context, context.params, {
    interrupts: walkCuts,
    yields: GAIT_YIELDS,
  });
}
