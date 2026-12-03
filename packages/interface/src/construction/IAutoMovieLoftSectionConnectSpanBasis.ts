/** The `kind: "basis"` variant of `ISpan`. */
export interface IAutoMovieLoftSectionConnectSpanBasis {
  /**
   * Select the existing complete spline coefficient field, overriding any
   * original native source on this span.
   */
  kind: "basis";

  /** Inclusive lower physical station in millimetres. */
  from: number;

  /**
   * Inclusive upper physical station in millimetres, strictly greater than
   * from with a finite difference.
   */
  to: number;
}
