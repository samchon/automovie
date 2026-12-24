/** What corrections took from an addition at one coordinate, or at the place or the turn of one frame. */
export interface ITaken {
  /** Number of the addition. */
  readonly addition: number;

  /** The most that was taken at one second. */
  readonly taken: number;

  /** The greatest size of the addition there, in the same unit. */
  readonly size: number;
}
