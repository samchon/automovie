import type { IAutoMovieCompilerLocation } from "../../compiler";

/** Absolute source time. */
export interface IAutoMovieShotSecond {
  readonly type: "second";
  readonly location?: IAutoMovieCompilerLocation;
  /** Seconds on the clock of the staging. */
  readonly seconds: number;
}
