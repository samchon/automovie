/** Which coordinates of a rig follow others while some are stated, and in which order. */
export interface IFollowerOrder {
  /** The coordinate to which each coupling gives its value, -1 for none. */
  readonly followers: readonly number[];

  /**
   * The couplings that give a value, each behind those that give what it or the range of its
   * follower reads. Those that read each other in a ring come last, as they are stated.
   */
  readonly order: readonly number[];

  /** Whether some of them read each other in a ring. */
  readonly cyclic: boolean;
}
