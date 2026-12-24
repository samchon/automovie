/** Unknowns of one statement, as `numberUnknowns` counts them. */
export interface IReadWays {
  /** Those whose change can change what it compares. */
  readonly reads: ReadonlySet<number>;

  /** Those of them that it lets move for itself. */
  readonly may: ReadonlySet<number>;
}
