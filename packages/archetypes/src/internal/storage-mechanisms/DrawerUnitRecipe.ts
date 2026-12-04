import type { AutoMovieArchetypeDrawerUnit } from "../../furniture/AutoMovieArchetypeDrawerUnit";

/*
 * The recipe values AutoMovieArchetypeDrawerUnit publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace DrawerUnitRecipe {
  /* Lists the two kind values accepted by `create`. */
  export const KINDS: readonly AutoMovieArchetypeDrawerUnit.IParams["kind"][] =
    ["chest", "filingCabinet"];
}
