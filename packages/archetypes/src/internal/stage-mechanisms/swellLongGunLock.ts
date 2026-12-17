import { LONG_GUN_LOCK_PIPES } from "./LONG_GUN_LOCK_PIPES";
import type { LongGunLockDrawn } from "./LongGunLockDrawn";
import { pipeFrontLongGunLock } from "./pipeFrontLongGunLock";

/**
 * Where a musket's supporting hand holds it, the swell of the stock, along
 * the gun from the butt, metres. The 1764 Manual Exercise puts the left hand
 * "at the swell" at the shoulder, the advance and the present, and at Make
 * Ready "about the middle of that part of the firelock between the Lock and
 * the Swell" (The Manual Exercise, as Ordered by His Majesty in 1764,
 * https://battlefields.org/learn/primary-sources/manual-exercise-ordered-his-majesty-1764).
 * The swell is the stock's bulge where the ramrod enters it, behind the
 * rearmost pipe (American Rifleman, The Redcoats' Brown Bess, 2009, and
 * collectors' descriptions, seen only in search results), so it is taken at
 * the tail pipe, whose place is `ESTIMATES.rod`'s: provisional, no measured
 * distance from the lock to the swell being found (searched: the 1764 Manual
 * Exercise, Museums Victoria ST 21813, American Rifleman;
 * records-firearms-flintlock.md).
 *
 * @param d The gun's dimensions.
 * @returns The swell's place along `+Z`.
 */
export function swellLongGunLock(d: LongGunLockDrawn): number {
  const breech: number = d.length! - d.barrel!;
  const front: number = pipeFrontLongGunLock(d);
  return front -
    ((LONG_GUN_LOCK_PIPES -
    1) *
    (front -
    breech)) / LONG_GUN_LOCK_PIPES;
}
