import type { AutoMovieArchetypeFoodPortion } from "../../../templates/props/AutoMovieArchetypeFoodPortion";

export const FOOD_PORTION_SIZES: Readonly<Record<AutoMovieArchetypeFoodPortion.Kind, Readonly<AutoMovieArchetypeFoodPortion.ISize>>> = {
  steak: { width: 0.12, height: 0.02, depth: 0.08, mass: 0.2 },
  piece: { width: 0.025, height: 0.02, depth: 0.025, mass: 0.012 },
  morsel: { width: 0.025, height: 0.02, depth: 0.025, mass: 0.01 },
};
