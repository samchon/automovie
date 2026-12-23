/**
 * A tethered fall's measure (`AutoMovieMotionHumanFlight.measureTether`).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFlightTethered {
  /** Seconds from the jump to the cord's going taut. */
  taut: number;

  /** Seconds from the jump to the lowest point. */
  lowest: number;

  /** The greatest drop below the anchor, metres. */
  drop: number;
}
