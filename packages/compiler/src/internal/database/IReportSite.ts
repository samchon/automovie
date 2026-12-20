/** One use of a shared value, retained only for the duration of a request. */
export interface IReportSite {
  /** Numeric indices and literal property names stay distinct. */
  readonly segments: readonly (string | number)[];
  readonly iterations: readonly number[];
}
