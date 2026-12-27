/** Projection specifying which public ports and controls a part reader evaluates. */
export interface IAutoMoviePartPoseRequest {
  /** Public port names to include in each posed frame table. */
  readonly ports: readonly string[];

  /** Public control names to include in each posed coordinate table. */
  readonly controls: readonly string[];
}
