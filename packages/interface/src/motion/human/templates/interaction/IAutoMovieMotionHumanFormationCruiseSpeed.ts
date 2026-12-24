/**
 * A cruising speed held until the frame brakes at the path's end.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFormationCruiseSpeed {
  /** Discriminator: a cruising speed. */
  type: "cruise";

  /** The cruising speed, metres per second. */
  speed: number;

  /** Absent from a cruising speed. */
  marks?: never;
}
