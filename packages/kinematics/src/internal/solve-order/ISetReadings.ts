/** Which bodies need each other while one set of statements holds. */
export interface ISetReadings {
  /** For each body the bodies that it reads, itself never among them. */
  readonly reads: readonly ReadonlySet<number>[];

  /** For each body the least one with which it is solved together. */
  readonly labels: readonly number[];

  /** For each statement the bodies that move for it. */
  readonly movers: ReadonlyMap<number, readonly number[]>;
}
