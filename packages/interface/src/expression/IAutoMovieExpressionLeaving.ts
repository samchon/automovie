/** A preset that goes while another comes. */
export interface IAutoMovieExpressionLeaving {
  /** The preset, never `neutral`. */
  preset: string;

  /**
   * How strongly it still applies.
   *
   * @minimum 0
   * @maximum 1
   */
  intensity: number;
}
