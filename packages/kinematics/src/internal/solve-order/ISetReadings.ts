/** Which bodies need each other while one set of statements holds. */
export interface ISetReadings {
  /** Nonempty rows in staging order, with the reader itself excluded. */
  readonly reads: ReadonlyMap<number, ReadonlySet<number>>;

  /** Whether two bodies belong to the same ring of readings. */
  readonly together: (first: number, second: number) => boolean;

  /** For each statement the bodies that move for it. */
  readonly movers: ReadonlyMap<number, readonly number[]>;
}
