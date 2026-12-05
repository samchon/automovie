/*
 * The recipe values AutoMovieArchetypeStageShaftProp publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Accepted profiles sharing this producer's geometry and actor contacts. */
const KINDS = ["pike", "shuo", "halberd"] as const;

export const StageShaftPropRecipe = {
  KINDS,
} as const;
