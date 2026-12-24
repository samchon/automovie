/** What one active statement has to do with the unknowns that may move. */
export interface IStatementRow {
  /** Number of the statement. */
  readonly statement: number;

  /** Unknowns that it may move, as `numberUnknowns` counts them. */
  readonly own: readonly number[];

  /** Unknowns that it reads and may not move. */
  readonly uses: readonly number[];
}
