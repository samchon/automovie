import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * One staged transfer between two fixed, parallel spacecraft handrails. The
 * performer is placed at rest within reach of the first rail, with the named
 * hand on the rail side of the body and a clear glide corridor. The law
 * validates the fixtures, rail geometry, clock and midpoint clearance against
 * the staged performer's arm reach.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSpacecraftGlide {
  /** The subject id of the stationary spacecraft prop. */
  spacecraft: string;

  /** The fixed bar or handle that the hand pushes off. */
  departure: string;

  /** The fixed bar or handle that the same hand catches. */
  arrival: string;

  /** The hand facing the rail side of the cabin. */
  hand: AutoMovieHumanSide;

  /**
   * Seconds spent in each of the two contact phases, finite and positive.
   *
   * @exclusiveMinimum 0
   */
  ramp: number;

  /**
   * Seconds of contact-free, constant-speed travel, finite and positive.
   *
   * @exclusiveMinimum 0
   */
  coast: number;

  /**
   * Inward grip displacement from the rail line at mid-coast, metres. Finite
   * and positive.
   *
   * @exclusiveMinimum 0
   */
  handClearance: number;
}
