/**
 * No target: a virtual opponent of the performer's own measure, for shadow
 * work and drills in the air.
 */
export interface IAutoMovieMotionTargetShadow {
  /** Discriminator. */
  kind: "none";
  /** The virtual opponent's height line; `middle` when absent. */
  line?: "low" | "middle" | "high";
  /**
   * Distance to the virtual opponent, metres; the performer's own arm length
   * (upper arm, forearm and hand) when absent
   * ({@link IAutoMovieMotionHumanPerformanceAim.range}).
   */
  range?: number;
}
