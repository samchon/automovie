import type { AutoMovieArchetypeCraftTool } from "../../props/AutoMovieArchetypeCraftTool";

/*
 * The recipe values AutoMovieArchetypeCraftTool publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace CraftToolRecipe {
  /* Every kind. */
  export const KINDS: readonly AutoMovieArchetypeCraftTool.Kind[] = [
    "paintbrush",
    "baton",
    "needle",
    "knittingNeedle",
  ];
}
