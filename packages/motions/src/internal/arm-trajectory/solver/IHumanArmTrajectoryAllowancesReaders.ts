import type { HumanArmTrajectoryAllowancesReader } from "./HumanArmTrajectoryAllowancesReader";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

/**
 * The pair readers.
 */
export type IHumanArmTrajectoryAllowancesReaders = Pick<IHumanArmTrajectoryModelContext, HumanArmTrajectoryAllowancesReader>;
