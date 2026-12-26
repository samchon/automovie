import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";

/** A part of a timing with its own clock, which begins at 0. */
export interface ITimingPieces {
  /** Seconds of the knots. */
  readonly times: readonly number[];

  /** Four coefficients of the parameter for each piece. */
  readonly coefficients: readonly number[];

  /** The signed coordinate whose length gave this timing, when retained. */
  readonly scalar?: AutoMovieKinematicsPathTiming.IScalar;
}
