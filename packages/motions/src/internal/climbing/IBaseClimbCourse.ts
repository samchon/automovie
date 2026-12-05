import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";

/** A climbing course plan, with the entered bar's translation. */
export interface IBaseClimbCourse extends IHumanPlan {
  /** Constant world translation of the entered bar, metres per second. */
  anchorVelocity?: IAutoMovieVector3;
}
