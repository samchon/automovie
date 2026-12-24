/** A goal that the tip of a chain does not reach. */
export interface IAutoMovieResolveMiss {
  /** Id of the node at the tip of the chain. */
  tip: string;

  /** Id of the goal node. */
  goal: string;

  /**
   * Metres from the solved tip to the goal, before the influence of the driver
   * blends the solved pose with the composed one.
   *
   * @minimum 0
   */
  distance: number;
}
