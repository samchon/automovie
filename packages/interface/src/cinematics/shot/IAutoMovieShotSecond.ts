import type { IAutoMovieCompilerLocation } from "../../compiler";

/** Absolute source time. OpenTimelineIO item.cpp:60–84. */
export interface IAutoMovieShotSecond {
  readonly type: "second";
  readonly location?: IAutoMovieCompilerLocation;
  /** Seconds on the performance's film clock. */
  readonly seconds: number;
}
