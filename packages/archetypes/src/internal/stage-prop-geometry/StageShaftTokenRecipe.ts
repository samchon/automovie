/*
 * The recipe values AutoMovieArchetypeStageShaftToken publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Accepted profiles sharing this producer's geometry and actor contacts. */
const KINDS = ["arrow", "bolt"] as const;

export const StageShaftTokenRecipe = {
  KINDS,
} as const;
