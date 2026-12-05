import type { IAutoMovieVector3 } from "@automovie/interface";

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
    return share >= 0 && share <= SHARE ? e0 / (1 - share) : e0 + e1;
  }
  return { x: summed(first.x, second.x), y: 0, z: summed(first.z, second.z) };
}

/**
 * The greatest share of a root's shift that the centre of mass may fail to
 * follow for the shift to be extrapolated: one half, above the two legs' 40 %
 * of the body's mass (de Leva 1996, J Biomech 29:1223, the male thigh, shank
 * and foot: 14.16, 4.33 and 1.37 % a leg), the share that stands planted while
 * the rest follows the root. A greater share, or a negative one, is not that of
 * planted legs, and its series is summed as far as it was read.
 */
const SHARE: number = 0.5;
