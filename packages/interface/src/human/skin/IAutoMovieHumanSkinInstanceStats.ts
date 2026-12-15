/** Runtime counters verifying zero warm regeneration or rebind calls. */
export interface IAutoMovieHumanSkinInstanceStats {
  /** Number of accepted pose or patch evaluations on this instance. */
  poseUpdates: number;

  /** Number of anatomy generation calls triggered by this instance (always zero). */
  anatomyGenerations: number;

  /** Number of bind preparation calls triggered by this instance (always zero). */
  bindPreparations: number;
}
