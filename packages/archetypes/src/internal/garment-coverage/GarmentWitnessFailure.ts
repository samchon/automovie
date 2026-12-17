/** First surface a failed outward witness segment met within the maximum standoff. */
export type GarmentWitnessFailure =
  /** No surface. */
  | "uncovered"
  /** A listed panel nearer than the minimum standoff. */
  | "tight"
  /**
   * A listed panel triangle turned against the skin at its own anchors in this
   * pose, from either side.
   */
  | "reversed"
  /**
   * The outer side of a listed panel triangle turned with the skin at its own
   * anchors, so the sample lies outside that part of the layer: skin passes
   * through the layer, or the layers of two skin walls cross in front of it.
   */
  | "crossed"
  /**
   * The inner side of a listed panel while other skin encloses the sample, so
   * the layer runs inside that flesh.
   */
  | "buried"
  /** A shell the requirement does not list. */
  | "foreign"
  /** The outer side of another skin surface. */
  | "obstructed"
  /**
   * Different surfaces at the same distance, or a sampled triangle without
   * area or turned against the smooth skin normal at its centroid, which has
   * no outward direction to sample.
   */
  | "unresolved";
