/**
 * The frame holds a fixed heading.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFormationFixedHeading {
  /** Discriminator: a fixed heading. */
  type: "fixed";

  /** The fixed heading, degrees. */
  heading: number;
}
