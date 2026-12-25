import type { AutoMovieArchetypeFoodPortion } from "../../models/props/household/AutoMovieArchetypeFoodPortion";

/**
 * Estimated size of each portion whose author states none, metres and
 * kilograms.
 *
 * They are a plated portion, a bite-sized piece cut from it and a morsel taken
 * with chopsticks.
 */
export const FOOD_PORTION_SIZES: Readonly<
  Record<
    AutoMovieArchetypeFoodPortion.Kind,
    AutoMovieArchetypeFoodPortion.ISize
  >
> = {
  steak: { width: 0.12, height: 0.02, depth: 0.08, mass: 0.2 },
  piece: { width: 0.025, height: 0.02, depth: 0.025, mass: 0.012 },
  morsel: { width: 0.025, height: 0.02, depth: 0.025, mass: 0.01 },
};
