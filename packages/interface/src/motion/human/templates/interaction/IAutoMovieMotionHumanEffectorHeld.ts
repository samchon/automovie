import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";

/** A point of a prop the person holds. */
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
}
