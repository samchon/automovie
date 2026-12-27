import { FIREARM_FLINTLOCK } from "./FIREARM_FLINTLOCK";
import type { ILongGunLockSizes } from "./ILongGunLockSizes";

/**
 * Estimated places, sizes and angles of the long guns' mechanisms. Only the
 * count of a musket's pipes is read.
 *
 * @reference [Museums Victoria ST 21813, Short Land pattern musket](https://collections.museumsvictoria.com.au/items/373555):
 *   its four brass ramrod tubes.
 */
export const LONG_GUN_LOCK_SIZES: Readonly<ILongGunLockSizes> = {
  flint: FIREARM_FLINTLOCK,
  rod: {
    radius: 0.0055,
    below: 0.022,
    pipes: 4,
    pipe: 0.1,
    ring: 0.01,
    band: 0.008,
    play: 0.0006,
    drop: 0.0095,
  },
  stud: {
    back: 0.03,
    width: 0.005,
    height: 0.005,
    length: 0.006,
    approach: 0.12,
  },
  bolt: {
    reach: 0.06,
    stroke: 0.09,
    lift: 70,
    radius: 0.009,
    handle: 0.005,
    body: 0.03,
    knob: 0.02,
    well: 0.02,
    stack: 0.014,
    floor: 0.03,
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
  breech: { radius: 0.0105, port: 0.07, body: 0.03 },
};
