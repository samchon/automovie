import type { AutoMovieArchetypeScenicBasket } from "../../props/AutoMovieArchetypeScenicBasket";

/*
 * The recipe values AutoMovieArchetypeScenicBasket publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace ScenicBasketRecipe {
  /* The two basket shapes in coil then fish order. */
  export const KINDS: readonly AutoMovieArchetypeScenicBasket.IParams["kind"][] =
    ["coilBasket", "woodenFishBasket"];
}
