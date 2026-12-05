import type { IHumanStandFootPlaced } from "./IHumanStandFootPlaced";
import type { IHumanStandFootPlanted } from "./IHumanStandFootPlanted";

/**
 * One foot of a quiet stance from its entry: planted, it rolls flat about its
 * bearing socket; otherwise it stands where it is placed throughout.
 */
export type IHumanStandFoot = IHumanStandFootPlanted | IHumanStandFootPlaced;
