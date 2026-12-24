/** How the value of one coordinate follows from others. */
export interface ICoordinateRule {
  readonly coordinate: number;
  /** The coordinates that it follows, one for a table. */
  readonly leaders: readonly number[];
  /** Factor of each leader, for a sum. */
  readonly factors: readonly number[];
  /** What is added to the sum. */
  readonly constant: number;
  /** Rows of a table, the leader's value first, or `null` for a sum. */
  readonly rows: Float64Array | null;
}
