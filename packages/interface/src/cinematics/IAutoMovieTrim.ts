import type { IAutoMovieCompilerLocation } from "../compiler";

/** Half-open shot-local interval. OpenTimelineIO 363d71e8a986 item.cpp:60–84. */
export interface IAutoMovieTrim {
  readonly type: "seconds";
  readonly location?: IAutoMovieCompilerLocation;

  /**
   * Shot-local seconds where the trim begins; finite and at least `0`.
   *
   * @minimum 0
   */
  readonly start: number;

  /**
   * Finite positive length of the trimmed span, in seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly duration: number;
}
