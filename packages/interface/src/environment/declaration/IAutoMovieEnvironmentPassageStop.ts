/** A place that a passage goes over between its ends. */
export interface IAutoMovieEnvironmentPassageStop {
  /** Anchor at the middle of the way there. The way has its height there. */
  at: readonly [entry: string, ...anchors: string[]];

  /**
   * Clear width there, metres. Absent, that of the passage. Between two places
   * the width changes evenly.
   *
   * @exclusiveMinimum 0
   */
  width?: number;

  /**
   * Level way along the passage, half of it before this place and half behind,
   * metres. A turn is level as far as its inner border needs, also when this
   * states less.
   *
   * @minimum 0
   */
  landing?: number;
}
