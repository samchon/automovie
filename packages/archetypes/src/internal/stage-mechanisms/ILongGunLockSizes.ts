import type { ILongGunLockSizesBolt } from "./ILongGunLockSizesBolt";
import type { ILongGunLockSizesLever } from "./ILongGunLockSizesLever";
import type { ILongGunLockSizesRod } from "./ILongGunLockSizesRod";

/** Authored sizes of the long guns' mechanisms, by mechanism. */
export interface ILongGunLockSizes {
  rod: Readonly<ILongGunLockSizesRod>;
  bolt: Readonly<ILongGunLockSizesBolt>;
  lever: Readonly<ILongGunLockSizesLever>;
}
