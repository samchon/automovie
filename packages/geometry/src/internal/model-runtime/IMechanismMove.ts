import type { IAutoMovieVector3 } from "@automovie/interface";

/** How a part moves with a leader and its follower. */
export interface IMechanismMove {
  /** Whether the leader moves it. */
  readonly leads: boolean;

  /** Whether the follower moves it. */
  readonly follows: boolean;

  /** The names of all other joints that move it. */
  readonly others: string;

  /** Where a place of the part goes, in the frame of the model. */
  readonly place: (
    at: IAutoMovieVector3,
    leader: number,
    follower: number,
  ) => IAutoMovieVector3;

  /** Where a direction of the part turns. */
  readonly along: (
    way: IAutoMovieVector3,
    leader: number,
    follower: number,
  ) => IAutoMovieVector3;

  /**
   * Bound how fast a place of the part goes while both joints go evenly from one pair of travels
   * to another in one unit of time.
   */
  readonly rates: (
    at: IAutoMovieVector3,
    from: IMechanismMove.Travels,
    to: IMechanismMove.Travels,
  ) => IMechanismMove.IRates;

  /** Bound how fast a unit direction of the part turns on the same way, radians in the unit of time. */
  readonly turning: (
    way: IAutoMovieVector3,
    from: IMechanismMove.Travels,
    to: IMechanismMove.Travels,
  ) => number;
}
export namespace IMechanismMove {
  /** Travels of the leader and of the follower, each in the unit of its joint. */
  export type Travels = readonly [leader: number, follower: number];

  /** Upper bounds that hold all the way. */
  export interface IRates {
    /** Metres in the unit of time. */
    readonly speed: number;

    /** How fast the velocity changes, metres in the square of that unit. */
    readonly acceleration: number;
  }
}
