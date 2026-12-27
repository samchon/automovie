/** What one rank misses, in tolerances. */
export interface IPoseMiss {
  /** Greatest error of a row. */
  readonly most: number;

  /** Weighted sum of the squared errors, and 0 where the greatest one is negligible. */
  readonly sum: number;

  /** Share of `sum` from rows whose slopes are all zero on the open unknowns. */
  readonly fixed?: number;
}
