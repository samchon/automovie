import type { IAlignedArmTrial } from "../arm-trajectory/solver/IAlignedArmTrial";
import { HUMAN_ARM_PREPARATION_ABORT } from "./HUMAN_ARM_PREPARATION_ABORT";

/** Internal ownership of an arm-group abort during synchronous preparation. */
export interface IHumanArmPreparationAbort {
  /** One native alignment solution, consumed before any handover is published. */
  armTrial?: IAlignedArmTrial;
  [HUMAN_ARM_PREPARATION_ABORT]?: (
    group: string,
    abort: unknown,
    stretches?: boolean,
  ) => void;
}
