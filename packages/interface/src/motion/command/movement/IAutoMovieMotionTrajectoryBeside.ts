import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/** The place kept beside another moving entity, such as a foal at heel. */
export interface IAutoMovieMotionTrajectoryBeside {
  /** A place beside a leader. */
  readonly type: "beside";

  /** The movement whose last body leads. */
  readonly leader: IAutoMovieMotionMovement;

  /** Metres from the leader on its own path: `x` to its left, `z` ahead. */
  readonly offset: Readonly<Record<"x" | "z", number>>;

  /**
   * Seconds it answers the leader late; none when absent.
   *
   * @minimum 0
   */
  readonly delay?: number;
}
