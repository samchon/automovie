import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";

/** Everything that goes to one target by the approach of one statement that asks for a straighter way. */
export interface IStraightRun {
  /** Number of the target in the list of all. */
  readonly target: number;

  /** Number of the statement. */
  readonly statement: number;

  /** The share of the straight line that it asks for, above 0. */
  readonly straight: number;

  /** The time of the movement. That of a root counts for all that goes with it. */
  readonly time: AutoMovieKinematicsApproachLaying.ITime;

  /** What moves, with the second from which each does. */
  readonly movers: readonly IStraightRun.IMover[];
}
export namespace IStraightRun {
  /** One freedom. */
  export interface IMover {
    /** Number of the body. */
    readonly body: number;

    /** Its root, or the number of a coordinate. */
    readonly freedom: "root" | number;

    /** The second from which it moves for this target alone. */
    readonly start: number;
  }
}
