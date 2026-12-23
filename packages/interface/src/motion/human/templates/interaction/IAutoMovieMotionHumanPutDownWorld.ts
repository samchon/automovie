import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanPutDown } from "./IAutoMovieMotionHumanPutDown";

/**
 * Set the prop down with its origin at a world point.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPutDownWorld
  extends IAutoMovieMotionHumanPutDown.IPlacementOptions {
  /** Discriminant of the world-point placement. */
  type: "world";
  /**
   * Target prop origin in world metres. Required when `on` and `onto` are
   * both absent.
   */
  to: IAutoMovieVector3;

  /** Never present: a world placement wears the prop on no bone. */
  on?: never;

  /** Never present: a world placement mounts the prop on no socket. */
  onto?: never;
}
