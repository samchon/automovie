import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/**
 * Held at a value that the solver chooses once for the interval.
 *
 * The value is the one nearest to the rest place that the rig states for the
 * chain that ends at the frame. A chain without a rest place is refused.
 */
export interface IAutoMovieDirectionRested {
  /** The variant. */
  readonly type: "rested";

  /**
   * The moment at which the rest place is compared. Absent, the middle of the
   * interval. Several contacts that follow each other on one place name the same
   * moment.
   */
  readonly at?: IAutoMovieInstantReference;
}
