/** What is solved together and what has to hold there. */
export interface IOpenSet {
  /** Roots and coordinates that may move, each by its number among those of all bodies. */
  readonly unknowns: ReadonlySet<number>;

  /** Numbers of the statements that read them. */
  readonly statements: ReadonlySet<number>;
}
