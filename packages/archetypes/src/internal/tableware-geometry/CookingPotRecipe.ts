import type { AutoMovieArchetypeCookingPot } from "../../props/AutoMovieArchetypeCookingPot";

/*
 * The recipe values AutoMovieArchetypeCookingPot publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** The two cooking-pot shapes in saucepan then stockpot order. */
const KINDS: readonly AutoMovieArchetypeCookingPot.IParams["kind"][] =
  ["saucepan", "stockpot"];

export const CookingPotRecipe = {
  KINDS,
} as const;
