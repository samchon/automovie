import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResult,
} from "@automovie/interface";

import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { walkCuts } from "../locomotion/walkCuts";
import { prepareSupportedTravelStance } from "../travel-actions/prepareSupportedTravelStance";

/** Prepare the authored walk with its footfalls, cuts and available overlays. */
export function prepareHumanWalkAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  return prepareSupportedTravelStance(context, context.params, {
    interrupts: walkCuts,
    yields: GAIT_YIELDS,
  });
}
