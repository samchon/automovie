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
}
