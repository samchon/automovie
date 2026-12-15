/** A cell without a compatible counterpart, with the cause. */
export interface IAutoMovieCaptureCellComparisonUnmatched {
  /** A compatible counterpart is absent, ambiguous or undrawn. */
  state: "unmatched";

  /** Cell name in this capture, or null when only the earlier round has it. */
  current: string | null;

  /** Cell name in the earlier round, or null when it has no counterpart. */
  earlier: string | null;

  /** Why the cell is unmatched. */
  cause: string;
}
