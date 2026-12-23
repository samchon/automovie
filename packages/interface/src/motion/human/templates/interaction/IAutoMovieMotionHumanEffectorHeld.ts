import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";

/**
 * A point of a prop the person holds.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanEffectorHeld {
  /** The variant's tag. */
  type: "held";
  /** The held prop. */
  prop: string;
  /** The prop's site (a tool's face, a wear socket); its origin when absent. */
  site?: string;
  /**
   * The held prop's line that the goal aligns with the target's +Z (a
   * tool's shaft from grip to head), leaving the turn about it to the
   * goal's freedom; the target's whole frame applies when absent.
   */
  axis?: IAutoMovieMotionHumanEffector.IAxis;
  /**
   * Where on `axis` the point lies, 0 at `from` and 1 at `to` (the strong or the
   * weak of a blade, the barrel of a bat); `site` decides when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  along?: number;
}
