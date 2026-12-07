import { LONG_GUN_LOCK_ESTIMATES } from "./LONG_GUN_LOCK_ESTIMATES";
import type { LongGunLockDrawn } from "./LongGunLockDrawn";

/**
 * The front pipe's middle along the gun, metres: `ESTIMATES.rod.pipe` behind
 * the muzzle.
 *
 * @param d The gun's dimensions.
 * @returns Its place along `+Z`.
 */
export function pipeFrontLongGunLock(d: LongGunLockDrawn): number {
  return d.length! - LONG_GUN_LOCK_ESTIMATES.rod.pipe;
}
