import type { IAutoMovieMotionHumanPutDown } from "./IAutoMovieMotionHumanPutDown";

/**
 * Wear the prop on a performer bone from `placed`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPutDownBone
  extends IAutoMovieMotionHumanPutDown.IPlacementOptions {
  /** Discriminant of the bone placement. */
  type: "bone";

  /** Never present: a bone placement has no world point. */
  to?: never;
  /** A performer bone and local frame that carry the prop from `placed`. */
  on: IAutoMovieMotionHumanPutDown.IParamsOn;

  /** Never present: a bone placement mounts the prop on no socket. */
  onto?: never;
}
