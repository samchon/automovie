import type { AutoMovieArchetypePalette } from "../../props/AutoMovieArchetypePalette";

/*
 * The recipe values AutoMovieArchetypePalette publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Both kinds. */
const KINDS: readonly AutoMovieArchetypePalette.Kind[] = [
  "palette",
  "cloth",
  "ribbon",
];

export const PaletteRecipe = {
  KINDS,
} as const;
