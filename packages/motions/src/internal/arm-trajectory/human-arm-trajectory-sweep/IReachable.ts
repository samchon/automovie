import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import { prepareHumanArmSweepBound } from "../clearance/prepareHumanArmSweepBound";
import { prepareHumanArmSweepHalfStepCarry } from "../clearance/prepareHumanArmSweepHalfStepCarry";
import type { IContext } from "../human-arm-trajectory-model/IContext";
import type { prepareHumanArmTrajectoryDeepestStep } from "../solver/prepareHumanArmTrajectoryDeepestStep";

/**
 * A shape in reach over an interval, and whether the audit leaves it unread
 * against each audit part.
 */
export interface IReachable {
  index: number;
  box: HumanArmTrajectoryBox;
  fixed: boolean;
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
  fixedSolid: ReturnType<IContext["fixedSolid"]>;
  carries: readonly ReturnType<typeof prepareHumanArmSweepHalfStepCarry>[];
  bound?: ReturnType<typeof prepareHumanArmSweepBound>;
  exact?: ReturnType<typeof prepareHumanArmTrajectoryDeepestStep>;
  steps?: ReturnType<ReturnType<typeof prepareHumanArmTrajectoryDeepestStep>>[];
  related: readonly boolean[];
}
