/**
 * The curve's own arclength over its whole length, times a turn, as a join
 * curve's parameter.
 *
 * The engine walks the loop from the seed by pseudo-arclength continuation.
 * It reads a point's parameter as its foot on the periodic cubic B-spline
 * through samples at uniform accumulated chord distances. Parameter 0 is the
 * seed's point and increases along `n_part x n_host`.
 */
export interface IAutoMovieConstructionArcParameter {
  /** Discriminator. */
  type: "arc";

  /**
   * How the part's rail leaves the curve: square to it (`square`, the default)
   * or leaning along the part's station lines (`station`), as under the phase
   * parameter, so a part that leaves its host along its own length keeps a
   * rail that runs round it even where the blend is wide. Where the curve runs
   * along a station line, and turns back in the part's phase, the lean falls to
   * nothing and the rail leaves square.
   */
  rail?: "square" | "station";
}
