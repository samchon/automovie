import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { prepareFixedArmCollisionSolid } from "../../arm-shape/HumanArmShapes";
import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import { prepareHumanArmSweepBound } from "../clearance/prepareHumanArmSweepBound";
import { prepareHumanArmSweepHalfStepCarry } from "../clearance/prepareHumanArmSweepHalfStepCarry";
import { prepareHumanArmTrajectoryDeepestStep } from "../solver/prepareHumanArmTrajectoryDeepestStep";

/**
 * A shape in reach over an interval, and whether the audit leaves it unread
 * against each audit part.
 */
export interface IReachable {
  index: number;
  box: HumanArmTrajectoryBox;
  slot: number;
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
  fixedSolid: ReturnType<typeof prepareFixedArmCollisionSolid>;
  carries: readonly ReturnType<typeof prepareHumanArmSweepHalfStepCarry>[];
  bound: ReturnType<typeof prepareHumanArmSweepBound>;
  steps: readonly ReturnType<ReturnType<typeof prepareHumanArmTrajectoryDeepestStep>>[];
  related: readonly boolean[];
}
