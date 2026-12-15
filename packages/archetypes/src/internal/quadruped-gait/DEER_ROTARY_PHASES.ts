import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * Constructed LH→RH→RF→LF rotary order: left fore leads, right hind leads.
 */
export const DEER_ROTARY_PHASES: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>> = {
  leftFore: 0,
  rightFore: 0.75,
  leftHind: 0.25,
  rightHind: 0.5,
};
