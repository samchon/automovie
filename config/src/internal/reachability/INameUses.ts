/** How sources and pages speak of names, gathered over many of them. */
export interface INameUses {
  /** Every word, in an import too. */
  words: Set<string>;

  /** Words that stand without a member behind them, so a member may be taken elsewhere. */
  whole: Set<string>;

  /** A word with the member taken from it, as `owner.member`. */
  members: Set<string>;
}
