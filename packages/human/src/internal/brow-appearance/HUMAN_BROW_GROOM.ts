import type { IHumanBrowGroom } from "./IHumanBrowGroom";

/**
 * Hairs of an ordinary brow.
 *
 * The source lays 208 locks on its one brow. Here a longer brow has more.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the number of hairs, their
 *   lengths along its brow and how they vary
 */
export const HUMAN_BROW_GROOM: IHumanBrowGroom = {
  perMm: 4.44,
  cluster: 3,
  segments: 6,
  length: { head: 1.72, body: 7.1, tail: 3.55 },
  width: { head: 0.009, tail: 0.002 },
};
