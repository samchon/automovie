import type { IHumanBrowGroom } from "./IHumanBrowGroom";

/**
 * Hairs of an ordinary brow.
 *
 * The source lays 208 locks on its one brow. Here a longer brow has more, with
 * fuller medial head hair lengths (4.5 mm) and medial-to-tail widths following
 * Park et al. (2017) so the inner head reads as soft full directional hairs and
 * tapers cleanly toward the lateral tail.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the lock clustering and
 *   body hair length (7.1 mm)
 */
export const HUMAN_BROW_GROOM: IHumanBrowGroom = {
  perMm: 5.4,
  cluster: 3,
  segments: 6,
  length: { head: 4.5, body: 7.1, tail: 3.8 },
  width: { head: 0.0096, tail: 0.0036 },
};
