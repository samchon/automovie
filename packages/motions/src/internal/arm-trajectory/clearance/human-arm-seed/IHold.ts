import type { IHoldNone as IHumanArmSeedHoldNone } from "./IHoldNone";
import type { IHoldFixed as IHumanArmSeedHoldFixed } from "./IHoldFixed";
import type { IHoldStill as IHumanArmSeedHoldStill } from "./IHoldStill";
import type { IHoldSolved as IHumanArmSeedHoldSolved } from "./IHoldSolved";

/**
 * How a waypoint holds.
 */
export type IHold = IHumanArmSeedHoldNone | IHumanArmSeedHoldFixed | IHumanArmSeedHoldStill | IHumanArmSeedHoldSolved;
