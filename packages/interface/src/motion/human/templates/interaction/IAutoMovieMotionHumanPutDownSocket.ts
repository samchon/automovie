import type { IAutoMovieMotionHumanPutDown } from "./IAutoMovieMotionHumanPutDown";

/**
 * Mount the prop on another prop's named socket from `placed`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPutDownSocket
  extends IAutoMovieMotionHumanPutDown.IPlacementOptions {
  /** Discriminant of the socket placement. */
  type: "socket";

  /** Never present: a socket placement has no world point. */
  to?: never;

  /** Never present: a socket placement wears the prop on no bone. */
  on?: never;
  /**
   * The other prop's socket the prop is set on, riding it from `placed` as
   * that prop's articulations pose it (an arrow nocked by its `nock` on a
   * bow's string, drawn back with it,
   * `IAutoMovieMotionHumanActionPlan.mounts`): the prop's own socket `via`
   * laid on the other's `point`, the prop's origin when `via` is absent.
   * Direct placement can follow a rigid receiver driven by an authored track
   * or initially mounted on a tracked carrier. The checked socket has
   * constant horizontal velocity and fixed attitude across the action. The
   * hand follows it through finger opening. At `placed`, the displayed source
   * frame must be within 10 mm and 15 degrees of the receiving frame. A track
   * defers receiver fit to the placement action, whose film clock is known
   * when the action is planned.
   */
  onto: IAutoMovieMotionHumanPutDown.IParamsOnto;
}
