/*
 * The recipe values AutoMovieArchetypeRopeStanchions publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** The estimated round base thickness, metres. */
const BASE_THICKNESS: number = 0.03;

export const RopeStanchionsRecipe = {
  BASE_THICKNESS,
} as const;
