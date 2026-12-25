/** A place that a passage goes over between its ends. */
export interface IAutoMovieEnvironmentPassageStop {
  /**
   * Anchor at the middle of the way there, or where its middle lines meet when a
   * `radius` rounds the turn. The way has its height there.
   */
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
   * metres. A corner is level as far as its inner border needs, also when this
   * states less.
   *
   * @minimum 0
   */
  landing?: number;

  /**
   * Radius of the bend on which the middle of the way turns here, metres, greater
   * than half the width beside it. The way keeps climbing round a bend, so bends in
   * turn make a spiral. A smaller one is laid as a corner, with a finding. Absent,
   * the way has a corner. Where the way goes straight on, it is not read.
   *
   * @exclusiveMinimum 0
   */
  radius?: number;
}
