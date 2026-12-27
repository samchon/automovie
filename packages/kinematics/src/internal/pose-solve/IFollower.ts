/** A coordinate whose value others give, in their own units. */
export interface IFollower {
  readonly follower: number;

  /** Its value at the present values of those that lead it. */
  readonly value: number;

  /** Name of the coupling or share in the rig. */
  readonly part: string;

  /** Whether the slope at these values can depend on the direction of travel. */
  readonly corner: boolean;

  /**
   * Its change for one unit of each leader.
   *
   * @param step Change of all coordinates that is wanted, in any length. At a corner of the law
   *   the side to which it goes counts. `null` where none is known yet.
   */
  readonly slopes: (
    step: ArrayLike<number> | null,
  ) => readonly IFollower.ISlope[];
}
export namespace IFollower {
  export interface ISlope {
    readonly leader: number;
    readonly slope: number;
  }
}
