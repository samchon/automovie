/** The range of a measure over one span with its values at both ends. */
export interface IEnclosed {
  /** No value of the span is below it. */
  readonly least: number;

  /** No value of the span is above it. */
  readonly most: number;

  /** The value at the begin, read from the right. */
  readonly first: number;

  /** The value at the end, read from the left. */
  readonly last: number;
}
