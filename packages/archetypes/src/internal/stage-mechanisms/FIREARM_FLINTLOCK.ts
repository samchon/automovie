import type { IFirearmFlintlock } from "./IFirearmFlintlock";

/**
 * The lock's places and angles, none read, each an estimate:
 *
 * - `side`: the lock off the barrel's line toward `-X`, metres.
 * - `pan`, `frizzen`, `cock`: the pan's and the frizzen's pivots ahead of the
 *   touch hole and the cock's pivot behind it, metres.
 * - `rise`: the pan above the barrel's line, metres.
 * - `height`: the frizzen's height, metres; `plate`: the lock plate's
 *   thickness, `depth`: the pan's depth, `steel`: the frizzen's thickness and
 *   `jaw`: the cock's radius, metres.
 * - `half`, `full`: the cock's travel back from its fired rest to half cock and
 *   to full cock, degrees. A replica cast from a 1746 Land Pattern lock gives
 *   its cock a 1.8 in throw, a straight distance, not an angle (Track of the
 *   Wolf, secondary).
 * - `open`: the frizzen's opening, degrees.
 */
export const FIREARM_FLINTLOCK: Readonly<IFirearmFlintlock> = {
  side: 0.03,
  pan: 0.015,
  frizzen: 0.03,
  cock: 0.04,
  rise: 0.012,
  height: 0.04,
  plate: 0.006,
  depth: 0.006,
  steel: 0.004,
  jaw: 0.004,
  half: 25,
  full: 50,
  open: 60,
};
