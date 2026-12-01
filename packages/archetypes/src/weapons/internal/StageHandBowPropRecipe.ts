/*
 * The recipe values AutoMovieArchetypeStageHandBowProp publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace StageHandBowPropRecipe {
  /* Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = ["longbow", "recurve", "horseBow"] as const;
}
