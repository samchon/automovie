/*
 * The recipe values AutoMovieArchetypeStagePoleBladeProp publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Accepted profiles sharing this producer's geometry and actor contacts. */
const KINDS = [
  "longBlade",
  "crescentBlade",
  "sideBlade",
  "serpentBlade",
] as const;

export const StagePoleBladePropRecipe = {
  KINDS,
} as const;
