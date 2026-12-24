/** The value that a coupling gives to a coordinate, and how it changes with those that lead it. */
export interface IRigFollow {
  /** The value, in the unit of the follower. */
  readonly value: number;

  /** Its slope by each leader, in the order of `leadersOf`. */
  readonly slopes: readonly IRigFollow.ISlope[];
}
export namespace IRigFollow {
  /** Change of the follower for one unit of one leader. Both sides differ only where the law has a corner. */
  export interface ISlope {
    /** Number of the leader. */
    readonly leader: number;

    /** Change where the leader falls. */
    readonly falling: number;

    /** Change where the leader grows. */
    readonly growing: number;
  }
}
