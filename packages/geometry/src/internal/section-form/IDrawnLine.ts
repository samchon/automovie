import type { IAutoMovieVector2 } from "@automovie/interface";

/** The line of one phase of a loop along its stations. */
export interface IDrawnLine {
  /** Read its place in the section plane at a station, both in metres. */
  (station: number): IAutoMovieVector2;

  /**
   * Read how far it moves in the section plane for each metre of station.
   *
   * At and beyond an end it is the slope with which the line leaves or reaches that end.
   */
  slope(station: number): IAutoMovieVector2;
}
