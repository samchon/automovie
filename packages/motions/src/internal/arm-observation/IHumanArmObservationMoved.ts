import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IProblem as IHumanArmTrajectoryProblem } from "../arm-trajectory/human-arm-trajectory/IProblem";

/**
 * A contact site that moved since the plan perceived it.
 */
export interface IHumanArmObservationMoved {
  error: IAutoMovieVector3;
  contact: IAutoMovieVector3;
  base: IHumanArmTrajectoryProblem["bases"][number];
}
