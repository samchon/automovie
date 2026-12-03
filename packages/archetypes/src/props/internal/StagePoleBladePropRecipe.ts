/*
 * The recipe values AutoMovieArchetypeStagePoleBladeProp publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace StagePoleBladePropRecipe {
  /* Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = [
    "longBlade",
    "crescentBlade",
    "sideBlade",
    "serpentBlade",
  ] as const;
}
