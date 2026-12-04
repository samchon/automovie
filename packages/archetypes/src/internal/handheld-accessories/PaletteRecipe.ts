import type { AutoMovieArchetypePalette } from "../../props/AutoMovieArchetypePalette";

/*
 * The recipe values AutoMovieArchetypePalette publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace PaletteRecipe {
  /* Both kinds. */
  export const KINDS: readonly AutoMovieArchetypePalette.Kind[] = [
    "palette",
    "cloth",
    "ribbon",
  ];
}
