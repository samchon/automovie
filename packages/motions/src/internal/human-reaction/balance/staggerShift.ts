import type { IAutoMovieVector3 } from "@automovie/interface";

import { STAGGER_SHIFT_SHARE } from "./STAGGER_SHIFT_SHARE";

/**
 * The level root shift putting the displayed centre of mass on the pendulum.
 *
 * Planted legs do not follow the root, so a shift `s` moves the centre of mass
 * by `(1 - r) s`, `r` the share that stays. The two residuals start a
 * geometric series summing to `e0 / (1 - r)`, Aitken's extrapolation (Aitken
 * 1926), with `r` read per level axis from the two readings. Adding them
 * alone would leave `r² e0`. The stagger's balance verdicts (4 mm outside the
 * hull at 1.4 s sideways, 12 mm at 1.71 s backward) read the same either way,
 * so that remainder is not their cause.
 *
 * @param first The residual with no shift, world metres, level.
 * @param second The residual with the first residual as the shift, world
 *   metres, level.
 * @returns The shift, world metres, level.
 */
export function staggerShift(
  first: IAutoMovieVector3,
  second: IAutoMovieVector3,
): IAutoMovieVector3 {
  function summed(e0: number, e1: number): number {
    if (Math.abs(e0) <= 1e-9) return e0 + e1;
    const share: number = e1 / e0;
    return share >= 0 && share <= STAGGER_SHIFT_SHARE
      ? e0 / (1 - share)
      : e0 + e1;
  }
  return { x: summed(first.x, second.x), y: 0, z: summed(first.z, second.z) };
}
