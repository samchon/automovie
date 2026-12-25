import type { IAutoMovieMotionInterval } from "../motion/schedule/IAutoMovieMotionInterval";

/** What was measured where a solver stopped, and against which bound. */
export interface IAutoMovieSolverWitness {
  /** The measure, contact, site, joint or constraint that limited the solver. */
  readonly task: string;

  /** Measured limiting quantity in `unit`; absent when the task has no size. */
  readonly measured?: number;

  /** Admitted limit in `unit`; absent when the task has none. */
  readonly bound?: number;

  /** Unit of `measured` and `bound`, such as `m`, `rad`, `deg` or `s`. */
  readonly unit?: string;

  /** Seconds that the solver covered; absent when the task is not timed. */
  readonly interval?: IAutoMovieMotionInterval;
}
