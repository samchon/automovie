/*
 * The recipe values AutoMovieArchetypeStageBladeCarrier publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace StageBladeCarrierRecipe {
  /* Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = ["scabbard", "sheath"] as const;
}
