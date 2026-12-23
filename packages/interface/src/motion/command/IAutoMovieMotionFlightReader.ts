import type { IAutoMovieProjectileState } from "../../physics/IAutoMovieProjectileState";
import type { IAutoMovieMotionInterval } from "../schedule/IAutoMovieMotionInterval";

/**
 * A prepared flight in world coordinates.
 *
 * @todo Waits for the engine to move any free body under declared forces and
 *   contacts. Then that motion of a free body replaces this type.
 */
export interface IAutoMovieMotionFlightReader {
  /** Flight window in film seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /**
   * Read the ball state, holding endpoint values outside the flight.
   *
   * @param time Film second.
   * @returns World position and velocity at the selected time.
   */
  at(time: number): IAutoMovieProjectileState;
}
