/** How the two broad faces of a stuffed cover swell out from its seam. */
export interface ICushionSwelling {
  /**
   * The faces from the middle, `at` 0, out to a side, `at` 1, with the share of
   * the full swelling at each place. At least two rows.
   */
  readonly rows: readonly {
    readonly at: number;
    readonly rise: number;
  }[];

  /** Share of the swelling that the filling keeps along the two `X` sides. */
  readonly side: number;
}
