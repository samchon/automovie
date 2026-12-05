import type { AutoMovieArchetypeCraftTool } from "../../props/AutoMovieArchetypeCraftTool";

/*
 * The recipe values AutoMovieArchetypeCraftTool publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Every kind. */
const KINDS: readonly AutoMovieArchetypeCraftTool.Kind[] = [
  "paintbrush",
  "baton",
  "needle",
  "knittingNeedle",
];

export const CraftToolRecipe = {
  KINDS,
} as const;
