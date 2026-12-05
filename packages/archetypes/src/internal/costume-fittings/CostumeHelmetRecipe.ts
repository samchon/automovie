/*
 * The recipe values AutoMovieArchetypeCostumeHelmet publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Accepted profiles sharing this producer's geometry and actor contacts. */
const KINDS = ["openHelmet", "closedHelmet", "brimmedHelmet"] as const;

export const CostumeHelmetRecipe = {
  KINDS,
} as const;
