import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";

/**
 * What a pram is built of where its author states nothing, metres. The maker
 * publishes none of these; every figure is an estimate.
 */
export const PRAM_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypePram.Dimension, number>>
> = {
  wheelWidth: 0.03,
  wall: 0.02,
  tyreDepth: 0.02,
  wheelRim: 0.012,
  spokeDiameter: 0.008,
  castorTrail: 0.03,
};
