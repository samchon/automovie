import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

/**
 * Return the two alternating diagonal phases of a rein-back stride.
 * Parameter limb: The named hoof.
 * Returns: Stride fraction, zero for the left fore and right hind, one half
 * for the opposite diagonal.
 */
export function reinBackPhaseEquineFootwork(
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
): number {
  return limb === "leftFore" || limb === "rightHind" ? 0 : 0.5;
}
