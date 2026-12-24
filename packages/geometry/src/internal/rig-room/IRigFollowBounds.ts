import type { IAutoMovieRigRange } from "@automovie/interface";

/** What a coupling gives to a coordinate while its leaders are anywhere in a box. */
export interface IRigFollowBounds extends IAutoMovieRigRange {
  /** What each leader can do to it, in the order of `leadersOf`. */
  readonly leaders: readonly IRigFollowBounds.ILeader[];
}
export namespace IRigFollowBounds {
  /** The most that one leader changes, wherever the others are in the box. */
  export interface ILeader {
    /** Number of the leader. */
    readonly leader: number;

    /** Length of the way of the follower while this leader goes once through its values, at most. */
    readonly way: number;

    /** Size of the steepest slope by this leader, at most. */
    readonly steepest: number;
  }
}
