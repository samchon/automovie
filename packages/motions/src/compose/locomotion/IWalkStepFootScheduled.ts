import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import type { IWalkStepFootFlight } from "./IWalkStepFootFlight";

/*
 * The foot schedule with a direct reference to the active footfall.
 */
export interface IWalkStepFootScheduled extends IAutoMovieMotionHumanWalkFoot.IScheduled {
  swing?: IWalkStepFootFlight;
}
