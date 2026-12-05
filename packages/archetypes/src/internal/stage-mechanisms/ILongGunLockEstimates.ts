import type { ILongGunLockEstimatesRod } from "./ILongGunLockEstimatesRod";
import type { ILongGunLockEstimatesBolt } from "./ILongGunLockEstimatesBolt";
import type { ILongGunLockEstimatesLever } from "./ILongGunLockEstimatesLever";

/** The `ESTIMATES`. */
export interface ILongGunLockEstimates {
  rod: Readonly<ILongGunLockEstimatesRod>;
  bolt: Readonly<ILongGunLockEstimatesBolt>;
  lever: Readonly<ILongGunLockEstimatesLever>;
}
