/** The two sides of an addition: what it changes, and what it takes its size from. */
export interface IAdditionSides {
  /** Bodies that it moves, rising. */
  readonly changed: readonly number[];

  /** Bodies whose movement below the additions it reads, rising. One that it also moves may be among them. */
  readonly read: readonly number[];

  /** Seconds by which it reads ahead of what it changes. 0 for one that follows. */
  readonly ahead: number;
}
