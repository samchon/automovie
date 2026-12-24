import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionInterval } from "../schedule/IAutoMovieMotionInterval";

/**
 * A spherical body launched without spin in a constant gravity field.
 *
 * @todo Waits for the engine to move any free body under declared forces and
 *   contacts. Then that motion of a free body replaces this type.
 */
export interface IAutoMovieMotionFlightLaunch {
  /** World centre at the start, in metres. */
  readonly origin: IAutoMovieVector3;

  /** Initial world velocity in metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** World acceleration in metres per second squared. */
  readonly gravity: IAutoMovieVector3;

  /**
   * Sphere radius in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /** Flight interval in film seconds. */
  readonly scope: IAutoMovieMotionInterval;
}
