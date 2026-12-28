/** One occurrence of a statement: its ids from outside to inside and its passes. */
export interface IAutoMovieStagingAddress {
  /**
   * Ids of the enclosing cycles and groups, then of the statement itself.
   *
   * Two bodies that a law lets stick together where they touch are joined from then on without a
   * statement of the author. Such a relation has the path of that law with `touch-0` behind it, the
   * next one of the same law `touch-1`.
   *
   * A relation with exclusions holds in parts. The first part has the path of the relation, the
   * part after the first exclusion has that path with `1` behind it, the next one with `2`.
   */
  readonly path: readonly string[];

  /**
   * The pass in each enclosing cycle, outermost first, counted from 0. A statement of the
   * `before` of a cycle has -1 there, and one of its `after` has -2.
   */
  readonly passes: readonly number[];
}
