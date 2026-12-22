/** The `kind: "arc"` variant of `IStretch`. */
export interface IAutoMovieConstructionSplitBandStretchArc {
  /**
   * A host-ring arc or a prepared shared seam; stretches are supplied in
   * loop-clock order.
   */
  kind: "arc";

  /** Initial host phase of an arc stretch, radians. */
  from: number;

  /**
   * Terminal host phase of the arc stretch, radians, with the realization
   * owning its intended orientation.
   */
  to: number;

  /**
   * Number of loop-clock intervals assigned to this stretch; all stretch
   * counts sum to the band's column count.
   */
  columns: number;
}
