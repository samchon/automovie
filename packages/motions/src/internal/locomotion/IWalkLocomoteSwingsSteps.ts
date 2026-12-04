import type { IAutoMovieMotionHumanWalkSteps } from "@automovie/interface";

import type { IWalkStepsPlanResult } from "../../internal/walk-step-schedule/IWalkStepsPlanResult";

/*
 * The swings of a walk's step schedule, enumerated once as the walk is planned
 * so every swing's constants are prepared before any second is read.
 */

/*
 * What the swings read of a step schedule: its stances and each foot's
 * swing.
 */
export interface IWalkLocomoteSwingsSteps {
  /*
   * The stances of both feet, in order.
   */
  stances: readonly Pick<
    IAutoMovieMotionHumanWalkSteps.IStance,
    "side" | "start" | "end"
  >[];

  /*
   * A foot's swing at a second, absent while it stands.
   */
  foot: IWalkStepsPlanResult["foot"];
}
