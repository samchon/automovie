import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * Coincident diagonals; the other diagonal lands half a stride later.
 */
export const DEER_TROT_PHASES: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>> = {
  leftFore: 0,
  rightFore: 0.5,
  leftHind: 0.5,
  rightHind: 0,
};
