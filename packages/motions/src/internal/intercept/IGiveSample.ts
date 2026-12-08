import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanLimbBeneathGoal } from "../reach-placement/IHumanLimbBeneathGoal";

/** One wrist goal and its displacement, reused across its preparation steps. */
export interface IGiveSample {
  held: IHumanLimbBeneathGoal;
  point: IAutoMovieVector3;
  shift: IAutoMovieVector3;
}
