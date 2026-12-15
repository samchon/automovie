/** Loose or slippery ground the feet sink into or slide on. */
export interface IAutoMovieMotionHumanStepMediumGround {
  /** The variant's tag. */
  type: "snow" | "sand" | "mud" | "ice";

  /** How deep a standing foot sinks, metres, 0 or more; 0 on ice. */
  depth: number;

  /** The static friction coefficient of the ground; unchecked when absent. */
  friction?: number;
}
