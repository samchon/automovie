/** A closing point at one end of the source axis. */
export interface IAutoMovieHumanSectionSourceSinglePole {
  /**
   * Discriminant selecting the lower end, upper end, or both ends of the
   * source axis.
   */
  end: "bottom" | "top";
  /** Physical station along this part's declared source axis, millimetres. */
  station: number;
}
