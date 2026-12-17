import type { IAutoMovieEnvironmentStairRunBetween } from "./IAutoMovieEnvironmentStairRunBetween";
import type { IAutoMovieEnvironmentStairRunGoing } from "./IAutoMovieEnvironmentStairRunGoing";

/** A flight's centre line on the plan, by both ends or by one and the going. */
export type IAutoMovieEnvironmentStairRun =
  | IAutoMovieEnvironmentStairRunBetween
  | IAutoMovieEnvironmentStairRunGoing;
