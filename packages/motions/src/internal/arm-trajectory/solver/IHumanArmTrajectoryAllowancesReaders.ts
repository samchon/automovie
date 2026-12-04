import type { HumanArmTrajectoryAllowancesReader } from "./HumanArmTrajectoryAllowancesReader";
import type { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";

/*
 * The pair readers.
 */
export type IHumanArmTrajectoryAllowancesReaders = Pick<HumanArmTrajectoryModel.IContext, HumanArmTrajectoryAllowancesReader>;
