/** Seconds that were tried, and what followed from them. */
export interface ISecondsTry<T> {
  /** Second of each moment as it was tried. */
  readonly seconds: Float64Array;

  /** Seconds by which each moment came later than it was tried. */
  readonly miss: Float64Array;

  /** Root of the sum of the squares of the misses that count. */
  readonly size: number;

  /** What was found along with them. */
  readonly answer: T;
}
