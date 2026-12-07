import type { IHoldFixed as IHumanArmSeedHoldFixed } from "./IHoldFixed";
import type { IHoldNone as IHumanArmSeedHoldNone } from "./IHoldNone";
import type { IHoldSolved as IHumanArmSeedHoldSolved } from "./IHoldSolved";
import type { IHoldStill as IHumanArmSeedHoldStill } from "./IHoldStill";

/**
 * How a waypoint holds.
 */
export type IHold = IHumanArmSeedHoldNone | IHumanArmSeedHoldFixed | IHumanArmSeedHoldStill | IHumanArmSeedHoldSolved;
