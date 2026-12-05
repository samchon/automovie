/*
 * The recipe values AutoMovieArchetypeStageHandBowProp publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Accepted profiles sharing this producer's geometry and actor contacts. */
const KINDS = ["longbow", "recurve", "horseBow"] as const;

export const StageHandBowPropRecipe = {
  KINDS,
} as const;
