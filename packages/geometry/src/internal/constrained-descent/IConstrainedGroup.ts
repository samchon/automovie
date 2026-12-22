/** Rows that read the same variable blocks. */
export interface IConstrainedGroup {
  /** The blocks the rows read, each once, in the order of the slopes' columns. */
  readonly blocks: readonly number[];
  /** One `ConstrainedRow` per row. A row may change its kind between solves only. */
  readonly kinds: Uint8Array;
  /** One value per row, in units of that row's scale. */
  readonly values: Float64Array;
  /** Derivative of each value, row by row, over the variables of `blocks`. */
  readonly slopes: Float64Array;
}
