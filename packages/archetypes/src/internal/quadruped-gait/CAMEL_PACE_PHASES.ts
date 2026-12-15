import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * Coincident lateral pairs, explicitly constructed for running pace.
 */
export const CAMEL_PACE_PHASES: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>> = {
  leftFore: 0,
  rightFore: 0.5,
  leftHind: 0,
  rightHind: 0.5,
};
