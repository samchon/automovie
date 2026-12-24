/** One occurrence of a statement: its ids from outside to inside and its passes. */
export interface IAutoMovieStagingAddress {
  /** Ids of the enclosing cycles and groups, then of the statement itself. */
  readonly path: readonly string[];

  /** The pass in each enclosing cycle, outermost first. */
  readonly passes: readonly number[];
}
