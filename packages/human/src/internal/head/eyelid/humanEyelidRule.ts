import type { IAutoMovieHumanEyelid } from "@automovie/interface";

/**
 * Lid margin constants, millimetres.
 *
 * ESTIMATE, all three, for an adult lid:
 *
 * - `band` fades the conjunctival return behind the margin into the lining. It
 *   spans a little more than the lid margin, which is about 2 mm wide (Gray
 *   1918), and must stay within the depth of the sac.
 * - `offset` sets the anterior edge outward of the posterior one. It must stay
 *   above zero, or the two edges of the margin fold onto each other, and below
 *   the margin's width.
 * - `gap` keeps the posterior edges of two closed lids apart. It stands for the
 *   tear film, which is thinner by an order of magnitude, and is wide enough to
 *   survive rounding to single precision at head height.
 */
export const humanEyelidRule: IAutoMovieHumanEyelid.IRule = {
  band: 2.5,
  offset: 0.25,
  gap: 0.03,
};
