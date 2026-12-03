/** The failure variant of `IResult`. */
export interface IAutoMovieFitHumanPhysicalStandingPoseResultUnresolved {
  /** A source or fit failed an admission condition. */
  success: false;

  /** The condition that refused the transfer. */
  reason:
    | "input"
    | "support-geometry"
    | "support-plane"
    | "anchor"
    | "fit"
    | "joint-limit"
    | "balance";

  /** Geometric residual in metres when fitting had already started. */
  residual?: number;
}
