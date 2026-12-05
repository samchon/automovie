/*
 * The recipe values AutoMovieArchetypeStageBladeCarrier publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Accepted profiles sharing this producer's geometry and actor contacts. */
const KINDS = ["scabbard", "sheath"] as const;

export const StageBladeCarrierRecipe = {
  KINDS,
} as const;
