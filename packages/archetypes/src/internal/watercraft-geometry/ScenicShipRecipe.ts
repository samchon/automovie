import type { AutoMovieArchetypeScenicShip } from "../../vehicles/AutoMovieArchetypeScenicShip";

/*
 * The recipe values AutoMovieArchetypeScenicShip publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Kind choices in historical sequence. */
const KINDS: readonly AutoMovieArchetypeScenicShip.Kind[] = [
  "oared",
  "squareSail",
  "wheelhouse",
];

export const ScenicShipRecipe = {
  KINDS,
} as const;
