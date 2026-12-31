/** What bounds a measure between the seconds at which it is read. */
export interface ITraceProof {
  /** Seconds beside the cuts of the measure between which `rates` has no bound, in any order. */
  readonly knots: readonly number[];

  /**
   * Bound the size of its first to fourth rate over a part without a cut or a knot, at the places 1 to 4.
   *
   * A rate that only a shorter part can bound is `Infinity`. The answer is `null` where no part that begins
   * with this one has a bound.
   */
  readonly rates: (start: number, end: number) => Float64Array | null;

  /** Maximum change from the nearer reading for gaps no wider than span, even without a derivative. */
  readonly travel?: (start: number, end: number, span: number) => number | null;
}
