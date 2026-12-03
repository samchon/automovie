/** No proof or violation for the remaining coverage, with why. */
export interface IAutoMovieSweptCapsuleCollisionDeferred {
  /** The complete interval lacks a proof. */
  success: false;
  /** Why remaining coverage could not be established. */
  reason: "unsupported-motion" | "budget" | "precision";
  /** Intervals examined before deferral. */
  compared: number;
}
