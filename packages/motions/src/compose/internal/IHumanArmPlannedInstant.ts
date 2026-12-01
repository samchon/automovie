import type {
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";

/*
 * What a plan's reading has of an instant at the families' values it reads.
 */
export interface IHumanArmPlannedInstant {
  /*
   * Its second.
   */
  seconds: number;

  /*
   * Each arm's own fit of its goal there, in the arms' order.
   */
  fits: (IAutoMovieMotionHumanArmAngles.IAngles | undefined)[];

  /*
   * Its base.
   */
  base?: HumanArmTrajectory.IProblem["bases"][number];

  /*
   * Each planned hand's finger state there.
   */
  fingers?: IAutoMovieMotionHumanPosture["joints"][];
}
