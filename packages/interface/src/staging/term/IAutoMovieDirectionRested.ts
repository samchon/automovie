/**
 * Held at a value that the solver chooses once for the interval.
 *
 * The value is the one nearest to the rest place that the rig states for the
 * chain that ends at the frame. A chain without a rest place is refused.
 */
export interface IAutoMovieDirectionRested {
  /** The variant. */
  readonly type: "rested";
}
