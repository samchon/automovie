import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IMaterialSource as IHumanArmTrajectoryModelMaterialSource } from "../human-arm-trajectory-model/IMaterialSource";
import type { IHumanArmBase } from "../kinematics/IHumanArmBase";
import type { IArm as IHumanArmTrajectoryArm } from "./IArm";

/**
 * One unchanged body and one or two arms on ordered waypoint times.
 */
export interface IProblem {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;
  /**
   * The waypoints' seconds, in time order.
   */
  times: readonly number[];
  /**
   * What every arm is read against at each waypoint, the arms of the problem
   * left out.
   */
  bases: readonly IHumanArmBase[];
  /**
   * Native body geometry for the authored hand support, when present.
   */
  material?: IHumanArmTrajectoryModelMaterialSource;
  /**
   * The arms, one or two.
   */
  arms: readonly IHumanArmTrajectoryArm[];
  /**
   * The ratio of the reach made at `t` of the reach, and of the return left
   * at `t` of the return: 0 at rest, 1 on the hold.
   */
  ratio: (t: number) => number;
}
