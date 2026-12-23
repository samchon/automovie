/**
 * A long fall's measure (`AutoMovieMotionHumanFlight.measureFall`).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFlightFallen {
  /** Seconds from the exit to the canopy's opening; to the landing without one. */
  open: number;

  /** Seconds from the exit to the landing. */
  land: number;

  /** The terminal speed of the falling shape, metres per second. */
  terminal: number;

  /** The speed at the landing, metres per second. */
  speed: number;
}
