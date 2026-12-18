/** A size stated as a share of the length of the bar or tube it belongs to. */
export interface IAutoMovieModelLengthShare {
  /**
   * The share, where 1 is the whole length between the first and the last
   * section.
   *
   * @minimum 0
   */
  share: number;
}
