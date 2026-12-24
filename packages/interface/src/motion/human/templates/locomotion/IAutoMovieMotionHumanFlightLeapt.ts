import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * A leap's measure (`AutoMovieMotionHumanFlight.measureLeap`).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFlightLeapt {
  /** Seconds in the air. */
  duration: number;

  /** The velocity at release, world metres per second. */
  velocity: IAutoMovieVector3;

  /** Where the feet land, world metres. */
  landing: IAutoMovieVector3;
}
