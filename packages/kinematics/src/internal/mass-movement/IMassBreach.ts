/** By how much the rows of a program cannot all hold. */
export interface IMassBreach {
  /** The least excess of the relaxed rows, in their unit. */
  readonly excess: number;

  /** Numbers of the pieces whose rows need all of it. */
  readonly pieces: readonly number[];
}
