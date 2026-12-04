import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";

interface IClimbPlan extends IHumanPlan {
  /** Constant world translation of the entered bar, metres per second. */
  anchorVelocity?: IAutoMovieVector3;
}

export type { IClimbPlan as IBaseClimbCourse };
