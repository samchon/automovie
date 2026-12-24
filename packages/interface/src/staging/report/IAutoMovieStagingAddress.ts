/** One occurrence of a statement: its ids from outside to inside and its passes. */
export interface IAutoMovieStagingAddress {
  /**
   * Ids of the enclosing cycles and groups, then of the statement itself.
   *
   * Two bodies that a law lets stick together where they touch are joined from then on without a
   * statement of the author. Such a relation has the path of that law with `touch-0` behind it, the
   * next one of the same law `touch-1`.
   */
  readonly path: readonly string[];

  /** The pass in each enclosing cycle, outermost first. */
  readonly passes: readonly number[];
}
