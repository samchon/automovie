import type { IAutoMovieJointCoupling } from "./IAutoMovieJointCoupling";

/** A follower interpolated linearly from a table of leader values. */
export interface IAutoMovieJointCouplingTable {
  /** The variant. */
  type: "table";

  /** The link whose joint leads. */
  leader: string;

  /**
   * At least two points with `leader` strictly increasing over the leader's
   * whole range. Between points the follower is interpolated linearly. The
   * table need not be monotone: a pistol's hammer falls as its slide
   * returns.
   *
   * @minItems 2
   */
  points: IAutoMovieJointCoupling.IPoint[];

  /**
   * Whether a pose may set the follower and derive the leader; false when
   * absent.
   */
  reversible?: boolean;
}
