import type { IAutoMovieResolvedPhase } from "./IAutoMovieResolvedPhase";

/** The seconds of all moments and the phases between them. */
export interface IAutoMovieResolvedSchedule {
  /** The second of each moment. Not a number for an event that never comes. */
  readonly seconds: Float64Array;

  /** The phases in order of time, without a gap. */
  readonly phases: readonly IAutoMovieResolvedPhase[];

  /** Preferred durations that gave way, with the seconds that are missing. */
  readonly missed: readonly IAutoMovieResolvedSchedule.IMiss[];
}
export namespace IAutoMovieResolvedSchedule {
  /** One preferred duration that gave way. */
  export interface IMiss {
    /** Number of the duration. */
    readonly duration: number;

    /** Seconds by which it is longer, negative for shorter. */
    readonly by: number;
  }
}
