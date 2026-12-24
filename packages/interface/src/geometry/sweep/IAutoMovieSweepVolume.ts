/** Volume of a sweep between its end sections. */
export interface IAutoMovieSweepVolume {
  /** Cubic metres. */
  volume: number;

  /**
   * Cubic metres by which a grid half as fine differs from it. Where the sweep is smooth the error
   * of `volume` is about a third of this. It says nothing of a detail that both grids miss.
   */
  difference: number;
}
