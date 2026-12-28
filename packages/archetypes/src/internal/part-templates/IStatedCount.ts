/** An authored count as it was stated, with the numbers that the object can have. */
export interface IStatedCount {
  /** The authored count, unchanged. */
  readonly count: number;

  /** The fewest that the object can have. */
  readonly least: number;

  /** The most that it can have. Absent, as many as an assembly holds. */
  readonly most?: number;

  /** Why it has that many. */
  readonly reason: string;
}
