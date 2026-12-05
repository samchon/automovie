import type { AutoMovieArchetypeDrawerUnit } from "../../furniture/AutoMovieArchetypeDrawerUnit";

/*
 * The recipe values AutoMovieArchetypeDrawerUnit publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Lists the two kind values accepted by `create`. */
const KINDS: readonly AutoMovieArchetypeDrawerUnit.IParams["kind"][] =
  ["chest", "filingCabinet"];

export const DrawerUnitRecipe = {
  KINDS,
} as const;
