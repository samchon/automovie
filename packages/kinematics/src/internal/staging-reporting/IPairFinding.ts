import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingOutcome,
} from "@automovie/interface";

/** What was found of two bodies over a time. */
export interface IPairFinding {
  /** Number of one body, not above the other one. */
  readonly a: number;
  readonly b: number;

  /** Number of the statement that decided what they may do, or -1. */
  readonly statement: number;

  /** Which of their links, or `null` for all of them. */
  readonly part: string | null;
  readonly interval: IAutoMovieMotionInterval;

  /** Least distance that was read, metres, or `null` for a pair that was not tested. */
  readonly least: number | null;

  /** Its second. */
  readonly worst: number | null;
  readonly outcome: IAutoMovieStagingOutcome;
}
