import type { ILongGunLockEstimatesBolt } from "./ILongGunLockEstimatesBolt";
import type { ILongGunLockEstimatesLever } from "./ILongGunLockEstimatesLever";
import type { ILongGunLockEstimatesRod } from "./ILongGunLockEstimatesRod";

/** Authored sizes of the long guns' mechanisms, by mechanism. */
export interface ILongGunLockEstimates {
  rod: Readonly<ILongGunLockEstimatesRod>;
  bolt: Readonly<ILongGunLockEstimatesBolt>;
  lever: Readonly<ILongGunLockEstimatesLever>;
}
