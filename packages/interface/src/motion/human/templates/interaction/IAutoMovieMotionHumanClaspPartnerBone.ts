import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";

/**
 * A hand's hold on one bone of a partner.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanClaspPartnerBone {
  /** Discriminant of the partner bone hold. */
  type: "bone";

  /** The partner's subject id. */
  subject: string;

  /**
   * The partner's bone held, as the hips for a waist or a lower leg for a
   * leg-up.
   */
  bone: AutoMovieHumanoidBone;

  /** Never present: a bone hold names no prop contact. */
  contact?: never;
}
