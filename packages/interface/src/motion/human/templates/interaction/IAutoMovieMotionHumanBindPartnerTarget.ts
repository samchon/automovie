import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionHumanBindPartner } from "./IAutoMovieMotionHumanBindPartner";

/**
 * A binding to a scene point, such as a chair's back rail.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBindPartnerTarget
  extends IAutoMovieMotionHumanBindPartner.ISlack {
  /** Discriminant of a binding to a scene target. */
  type: "target";
  /**
   * The scene point the region is bound to, such as a chair's back rail;
   * absent when a second region is bound.
   */
  target: IAutoMovieMotionTarget;

  /** Never present: a target binding names no second region. */
  region?: never;
}
