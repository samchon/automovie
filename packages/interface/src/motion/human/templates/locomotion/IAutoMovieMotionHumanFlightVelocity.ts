import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * A body launched at a known velocity, such as a dive or a thrown partner.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFlightVelocity {
  /** The variant's tag. */
  type: "velocity";

  /** The centre of mass's velocity, world metres per second. */
  velocity: IAutoMovieVector3;

  /** The body's turning rate, world radians per second; none when absent. */
  spin?: IAutoMovieVector3;
}
