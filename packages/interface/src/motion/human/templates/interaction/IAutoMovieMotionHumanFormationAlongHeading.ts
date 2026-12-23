/**
 * The frame heads along the path.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFormationAlongHeading {
  /** Discriminator: along the path. */
  type: "along";

  /** Absent from a heading along the path. */
  heading?: never;
}
