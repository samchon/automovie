import type { IAutoMovieMesh, IAutoMovieProfilePoint } from "@automovie/interface";

export interface ITennisRacketHeadResult {
  rim: IAutoMovieMesh;
  strings: IAutoMovieMesh;
  /** Centerline and midsection width of the left solid arm beside the throat opening. */
  support?: { from: IAutoMovieProfilePoint; to: IAutoMovieProfilePoint; width: number };
}
