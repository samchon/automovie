import type { IAutoMovieDecodedScore } from "@automovie/interface";

/** A score's tempo map and its reader. */
export interface IScoreTempoMap {
  /** The tempo changes, one per tick. */
  readonly tempos: readonly IAutoMovieDecodedScore.ITempo[];

  /** Tempo in force at a tick, or null before the first tempo. */
  readonly at: (tick: number) => IAutoMovieDecodedScore.ITempo | null;

  /** Score seconds at a tick; null before the first tempo. */
  readonly seconds: (tick: number) => number | null;

  /** The report of no tempo at tick 0; null when one is set there. */
  readonly missing: IAutoMovieDecodedScore.IUnsupported | null;
}
