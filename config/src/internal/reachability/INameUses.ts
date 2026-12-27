/** How sources and pages speak of names, gathered over many of them. */
export interface INameUses<T = Set<string>> {
  /** Every word, in an import too. */
  words: T;

  /** Words that stand without a member behind them, so a member may be taken elsewhere. */
  whole: T;

  /** A word with the member taken from it, as `owner.member`. */
  members: T;
}
