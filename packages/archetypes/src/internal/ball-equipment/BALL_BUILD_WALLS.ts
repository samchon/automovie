import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";

/**
 * The wall of a hollow ball that no thin shell stands for, metres, where its
 * author states none.
 *
 * All are authored, since no measured wall was read. An oval ball's panels,
 * lining and bladder take 4 mm together; between 2 and 6 mm a ball of that size
 * and mass changes its moment of inertia by about 4 %. A squash ball takes 6 mm,
 * at which rubber of 1100 kg/m3 weighs the 24 g of its rule at 40 mm across.
 */
export const BALL_BUILD_WALLS: Readonly<
  Partial<Record<AutoMovieArchetypeBall.Kind, number>>
> = {
  rugby: 0.004,
  americanFootball: 0.004,
  squash: 0.006,
};
