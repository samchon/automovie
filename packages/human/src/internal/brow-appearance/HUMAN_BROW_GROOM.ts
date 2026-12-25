import type { IHumanBrowGroom } from "./IHumanBrowGroom";

/**
 * Hairs of an ordinary brow.
 *
 * The source lays 208 locks on its one brow. Here a longer brow has more, and
 * medial-to-tail widths follow Park et al. (2017) with a fuller tail so outer
 * brow hairs remain clearly legible at both close-up and whole-body distances.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the lock clustering and
 *   body hair length (7.1 mm)
 */
export const HUMAN_BROW_GROOM: IHumanBrowGroom = {
  perMm: 5.0,
  cluster: 3,
  segments: 6,
  length: { head: 2.2, body: 7.1, tail: 4.2 },
  width: { head: 0.0085, tail: 0.003 },
};
