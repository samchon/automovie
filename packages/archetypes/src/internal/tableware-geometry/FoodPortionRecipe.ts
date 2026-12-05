import type { AutoMovieArchetypeFoodPortion } from "../../props/AutoMovieArchetypeFoodPortion";

/*
 * The recipe values AutoMovieArchetypeFoodPortion publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Every kind. */
const KINDS: readonly AutoMovieArchetypeFoodPortion.Kind[] = [
  "steak",
  "piece",
  "morsel",
];

export const FoodPortionRecipe = {
  KINDS,
} as const;
