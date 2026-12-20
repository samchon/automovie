/** Euclidean length of two or three perpendicular offsets. */
export interface IAutoMovieModelDistance<Dimension extends string = string> {
  readonly type: "distance";
  /** Signed offsets in metres or ratios. All must share the output unit. */
  readonly offsets:
    | readonly [Dimension, Dimension]
    | readonly [Dimension, Dimension, Dimension];
}
