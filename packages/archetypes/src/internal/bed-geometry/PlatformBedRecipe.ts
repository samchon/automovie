import type { AutoMovieArchetypePlatformBed } from "../../furniture/AutoMovieArchetypePlatformBed";

/*
 * The recipe values AutoMovieArchetypePlatformBed publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace PlatformBedRecipe {
  /* Platform size selectors admitted by `create`. */
  export const KINDS: readonly AutoMovieArchetypePlatformBed.IParams["kind"][] =
    ["single", "double"];
}
