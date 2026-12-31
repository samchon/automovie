import type { IAutoMovieVector2 } from "@automovie/interface";

/** One entry of an outline with the places at which it begins and ends, and its length. */
export interface IOutlineRun {
  readonly start: IAutoMovieVector2;
  readonly end: IAutoMovieVector2;
  readonly length: number;
}
