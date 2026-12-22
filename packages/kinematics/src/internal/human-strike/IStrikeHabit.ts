/** What a performer brings to one blow, beside what the author states. */
export interface IStrikeHabit {
  /** Contact speed in m/s, null for a delivery of constant acceleration. */
  readonly speed: number | null;

  /** Seconds before the performer answers a change of the target. */
  readonly delay: number;

  /**
   * Draw where the blow lands beside its aim, along the target's +X and +Z.
   *
   * @param pace The mean speed of the movement, m/s.
   * @param radius The farthest that it may land, metres.
   */
  readonly miss?: (pace: number, radius: number) => readonly [number, number];
}
