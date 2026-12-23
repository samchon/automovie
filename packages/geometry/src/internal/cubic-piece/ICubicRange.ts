/** The least and the greatest value of a cubic over a span, with their places. */
export interface ICubicRange {
  readonly least: number;

  /** The first place in the span with the least value. */
  readonly leastAt: number;

  readonly greatest: number;

  /** The first place in the span with the greatest value. */
  readonly greatestAt: number;
}
