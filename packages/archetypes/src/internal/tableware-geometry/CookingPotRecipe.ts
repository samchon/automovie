import type { AutoMovieArchetypeCookingPot } from "../../props/AutoMovieArchetypeCookingPot";

/*
 * The recipe values AutoMovieArchetypeCookingPot publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace CookingPotRecipe {
  /* The two cooking-pot shapes in saucepan then stockpot order. */
  export const KINDS: readonly AutoMovieArchetypeCookingPot.IParams["kind"][] =
    ["saucepan", "stockpot"];
}
