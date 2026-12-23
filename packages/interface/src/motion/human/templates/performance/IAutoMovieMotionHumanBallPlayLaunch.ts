import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * A launch of the ball by an action.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBallPlayLaunch {
  /** Event discriminant. */
  kind: "launch";

  /** Film second of the launch. */
  time: number;

  /** Scene subject id of the launching performer. */
  subject: string;

  /** Name of the launching action's placed segment. */
  action: string;

  /**
   * The flight's initial point, world metres: the ball centre for a sphere
   * launch.
   */
  point: IAutoMovieVector3;

  /** The flight's initial velocity, world m/s. */
  velocity: IAutoMovieVector3;
}
