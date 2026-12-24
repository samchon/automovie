import type { IFirearmFlintlock } from "./IFirearmFlintlock";
import type { ILongGunLockSizesBolt } from "./ILongGunLockSizesBolt";
import type { ILongGunLockSizesBreech } from "./ILongGunLockSizesBreech";
import type { ILongGunLockSizesLever } from "./ILongGunLockSizesLever";
import type { ILongGunLockSizesRod } from "./ILongGunLockSizesRod";
import type { ILongGunLockSizesStud } from "./ILongGunLockSizesStud";

/** The sizes of the long guns' mechanisms, by mechanism. */
export interface ILongGunLockSizes {
  /** A musket's lock. */
  flint: Readonly<IFirearmFlintlock>;

  /** A musket's ramrod. */
  rod: Readonly<ILongGunLockSizesRod>;

  /** A musket's bayonet stud. */
  stud: Readonly<ILongGunLockSizesStud>;

  /** A rifle's bolt. */
  bolt: Readonly<ILongGunLockSizesBolt>;

  /** A lever action's lever and hammer. */
  lever: Readonly<ILongGunLockSizesLever>;

  /** The breech block of a carbine, a shotgun and a lever action. */
  breech: Readonly<ILongGunLockSizesBreech>;
}
