/*
 * The recipe values AutoMovieArchetypeJerseyBarrier publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Lower-face slope above the ground, degrees, per FHWA-RD-89-036 Figure 1. */
const LOWER_FACE: number = 55;

export const JerseyBarrierRecipe = {
  LOWER_FACE,
} as const;
