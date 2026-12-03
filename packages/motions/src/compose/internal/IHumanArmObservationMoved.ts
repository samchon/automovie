import type { IAutoMovieVector3 } from "@automovie/interface";

import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";

/*
 * A contact site that moved since the plan perceived it.
 */
export interface IHumanArmObservationMoved {
  error: IAutoMovieVector3;
  contact: IAutoMovieVector3;
  base: HumanArmTrajectory.IProblem["bases"][number];
}
