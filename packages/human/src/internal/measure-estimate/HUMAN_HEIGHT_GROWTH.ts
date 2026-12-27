import type { HumanMeasureName } from "./HumanMeasureName";

/**
 * Heights and the back of children over their stature, as a share of it and what is added, in millimetres. ESTIMATE: the lines through the
 * means of statures from 930 to 1400 in two surveys, which miss none of them by more than 17.
 *
 * - O'Brien and Girshick 1941 (USDA Miscellaneous Publication 366, 147,000 children of 4 to 17 years): cervicale, the waist at the lowest rib and
 *   the tape along the back.
 * - Snyder et al. 1977 (UM-HSRI-77-17, 4,127 children): suprasternale and the armpit. The survey took no acromion, which lies 3 to 4
 *   over suprasternale in adults.
 */
export const HUMAN_HEIGHT_GROWTH: Readonly<Partial<Record<HumanMeasureName, readonly [share: number, added: number]>>> = {
  cervicaleHeight: [0.93, -115],
  suprasternaleHeight: [0.862, -80],
  acromialHeight: [0.862, -80],
  axillaHeight: [0.825, -110],
  waistHeight: [0.75, -160],
  backNeckToWaist: [0.185, 47],
};
