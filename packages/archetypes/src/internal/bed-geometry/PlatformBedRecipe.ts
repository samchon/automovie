import type { AutoMovieArchetypePlatformBed } from "../../furniture/AutoMovieArchetypePlatformBed";

/*
 * The recipe values AutoMovieArchetypePlatformBed publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Platform size selectors admitted by `create`. */
const KINDS: readonly AutoMovieArchetypePlatformBed.IParams["kind"][] =
  ["single", "double"];

export const PlatformBedRecipe = {
  KINDS,
} as const;
