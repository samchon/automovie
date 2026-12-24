/**
 * A frame carried by a performer: their placed root and heading.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFormationGuide {
  /** The discriminator. */
  kind: "guide";

  /** The guide performer, composed before the members who read it. */
  subject: string;
}
