import type { IAutoMovieHumanFootFrame } from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * Dimensions of a person whose feet are not measured: ANSUR II's women's and
 * men's foot length over stature, breadth over length and lateral malleolus
 * line, mixed by the masculine-feminine control (+1 feminine, -1 masculine).
 *
 * @param stature Stature in world millimetres.
 * @param sex Masculine-feminine control.
 * @param scale Calibration millimetres per world millimetre.
 */
export function humanFootConstructionExpected(
  stature: number,
  sex: number,
  scale: number,
): IAutoMovieHumanFootFrame.IDimensions {
  const e = HUMAN_FOOT_PRIOR_PRIOR.expected;
  const men: number = Math.min(1, Math.max(0, (1 - sex) / 2));
  function mix(pair: readonly [number, number]): number {
    return pair[0] + (pair[1] - pair[0]) * men;
  }
  const length: number = mix(e.length) * stature;
  return {
    length: length * scale,
    breadth: mix(e.breadth) * length * scale,
    ankle:
      mix([
        e.ankle[0][0] + e.ankle[0][1] * stature,
        e.ankle[1][0] + e.ankle[1][1] * stature,
      ]) * scale,
  };
}
