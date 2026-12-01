/*
 * The recipe values AutoMovieArchetypeCostumeHelmet publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace CostumeHelmetRecipe {
  /* Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = ["openHelmet", "closedHelmet", "brimmedHelmet"] as const;
}
