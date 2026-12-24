import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * An effector-local point and its maximum world displacement in metres from the
 * goal's requested rigid pose. Limb fitting and tool trajectories share this
 * physical tolerance.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieHumanEffectorPointLimit {
  /** The point from the end joint in its own frame, metres. */
  contact: IAutoMovieVector3;

  /**
   * The largest displacement from where the goal's point and rotation place it,
   * metres.
   */
  bound: number;
}
