import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { HumanArmTrajectoryAllowancesReader } from "./HumanArmTrajectoryAllowancesReader";

/**
 * The pair readers.
 */
export type IHumanArmTrajectoryAllowancesReaders = Pick<IHumanArmTrajectoryModelContext, HumanArmTrajectoryAllowancesReader>;
