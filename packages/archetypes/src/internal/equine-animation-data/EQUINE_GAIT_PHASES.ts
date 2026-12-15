import type { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * When each hoof lands, as a fraction of the stride from the left fore's
 * landing.
 *
 * The walk is the lateral sequence left hind, left fore, right hind, right
 * fore with the pairs half a stride apart (Table 4: fore and hind ratios
 * 0.50); the quarter-stride lag from a hind hoof to the fore hoof of its side
 * is the even four-beat walk's, which the paper does not give as a number.
 * The trot lands diagonal pairs together. The left canter lands right hind,
 * then right fore with left hind, then left fore (fore ratio 0.73, hind ratio
 * 0.32). The left transverse gallop lands right hind, left hind, right fore,
 * left fore (fore ratio 0.78, hind ratio 0.29); the lag from the hind pair to
 * the fore pair is not in the paper, and is set so the right hind lands 0.05
 * of a stride after the left fore lifts off at the gallop's longest measured
 * duty factor of 0.37, the suspension that makes the gait a gallop: an
 * estimate.
 */
export const EQUINE_GAIT_PHASES: Readonly<
  Record<AutoMovieArchetypeEquineGait.Gait, Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>>>
> = {
  walk: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
  trot: { leftFore: 0, rightFore: 0.5, leftHind: 0.5, rightHind: 0 },
  canter: { leftFore: 0, rightFore: 0.73, leftHind: 0.73, rightHind: 0.41 },
  gallop: { leftFore: 0, rightFore: 0.78, leftHind: 0.71, rightHind: 0.42 },
};
