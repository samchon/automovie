import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** What of one body may leave its way for a time, and what goes with it. */
export interface IDeparting {
  /** Number of the body. */
  readonly body: number;

  /** Seconds in which it may. */
  readonly interval: IAutoMovieMotionInterval;

  /** Numbers of the coordinates that a search moves. */
  readonly coordinates: readonly number[];

  /** Whether a search shifts the root too, in the axes in which its place is written. */
  readonly root: boolean;

  /** Number of the relation in whose axes the root is written, or -1 for the world. */
  readonly holder: number;

  /** Links that something holds in that time. They go where the movement has them although the root is shifted. */
  readonly tied: readonly number[];

  /** Coordinates that lead these there. */
  readonly follow: readonly number[];
}
