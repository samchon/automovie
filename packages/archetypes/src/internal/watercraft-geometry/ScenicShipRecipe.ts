import type { AutoMovieArchetypeScenicShip } from "../../vehicles/AutoMovieArchetypeScenicShip";

/*
 * The recipe values AutoMovieArchetypeScenicShip publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace ScenicShipRecipe {
  /* Kind choices in historical sequence. */
  export const KINDS: readonly AutoMovieArchetypeScenicShip.Kind[] = [
    "oared",
    "squareSail",
    "wheelhouse",
  ];
}
