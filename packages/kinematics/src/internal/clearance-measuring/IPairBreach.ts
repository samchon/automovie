import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** One time in which a pair is too near. */
export interface IPairBreach {
  readonly interval: IAutoMovieMotionInterval;

  /** Whether the poses at both ends of the time are themselves too near. */
  readonly startsBelow: boolean;
  readonly endsBelow: boolean;

  /** Least distance that was read, metres. */
  readonly least: number;

  /** Its second. */
  readonly worst: number;
}
