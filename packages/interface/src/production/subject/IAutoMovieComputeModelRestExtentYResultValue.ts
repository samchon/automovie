/** The `IResult`. */
export interface IAutoMovieComputeModelRestExtentYResultValue {
  /**
   * Lowest measured model-space Y in metres, which may be above or below the
   * model origin.
   */
  min: number;
  /**
   * Highest measured model-space Y in metres; subtract min to obtain the
   * measured vertical span. The returned scalar pair is newly allocated.
   */
  max: number;
}
