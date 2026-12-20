/**
 * Exact frames per production second.
 *
 * The compiler reduces the ratio. OpenTimelineIO 363d71e8a986 rationalTime.h:280–392.
 */
export interface IAutoMovieProductionFrameRate {
  /**
   * Positive safe-integer frame-rate numerator.
   *
   * @exclusiveMinimum 0
   * @maximum 9007199254740991
   * @multipleOf 1
   */
  readonly numerator: number;

  /**
   * Positive safe-integer frame-rate denominator.
   *
   * @exclusiveMinimum 0
   * @maximum 9007199254740991
   * @multipleOf 1
   */
  readonly denominator: number;
}
