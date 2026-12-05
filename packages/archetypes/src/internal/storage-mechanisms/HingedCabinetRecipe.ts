import type { AutoMovieArchetypeHingedCabinet } from "../../furniture/AutoMovieArchetypeHingedCabinet";

/*
 * The recipe values AutoMovieArchetypeHingedCabinet publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Lists the two kind values accepted by `create`. */
const KINDS: readonly AutoMovieArchetypeHingedCabinet.IParams["kind"][] =
  ["wardrobe", "locker"];

export const HingedCabinetRecipe = {
  KINDS,
} as const;
