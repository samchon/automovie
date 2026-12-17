import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/** Prepare a staged arm trajectory and its supporting body motion on the active clock. */
export interface IAutoMovieMotionHumanPartReachArm<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "reachArm";

  /**
   * Request only the arm when the enclosing composition owns its support.
   * Omission joins the admitted support changes with the arm.
   */
  readonly projection?: "arm";

  /** Live targets, optional body recourse and stages resolved only after the input guards. */
  readonly props: Omit<IAutoMovieMotionHumanReach.IArm<Instant>, "phases">;
}
