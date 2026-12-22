import type { ILongGunLockEstimates } from "./ILongGunLockEstimates";

/**
 * Authored places, sizes and angles of the long guns' mechanisms.
 *
 * - `rod`: the ramrod's radius, its line below the barrel's, the front pipe's
 *   middle behind the muzzle, a pipe's half length and its radius, metres.
 * - `bolt`: the handle's reach, the stroke back, the bolt's radius and the
 *   handle's, the bolt's body behind its stroke, the handle's place ahead of
 *   the bolt's tail and the magazine's opening above the barrel's line,
 *   metres, and the lift, degrees.
 * - `lever`: the lever's swing and the hammer's fall, degrees; the loop's
 *   length, its pivot below the barrel's line and ahead of the trigger, its
 *   end's drop, the lever's and the hammer's radius, the hammer's pivot above
 *   the line and behind the breech, and its spur's rise and lean, metres.
 */
export const LONG_GUN_LOCK_ESTIMATES: Readonly<ILongGunLockEstimates> = {
  rod: { radius: 0.0055, below: 0.022, pipe: 0.1, ring: 0.01, band: 0.008 },
  bolt: {
    reach: 0.06,
    stroke: 0.09,
    lift: 70,
    radius: 0.009,
    handle: 0.005,
    body: 0.03,
    knob: 0.02,
    well: 0.02,
  },
  lever: {
    swing: 60,
    hammer: 40,
    loop: 0.11,
    drop: 0.04,
    ahead: 0.03,
    depth: 0.08,
    radius: 0.005,
    rise: 0.02,
    back: 0.06,
    spur: 0.05,
    lean: 0.01,
  },
};
