/**
 * A fitted regression line, response = a + b * predictor. The table that holds
 * it states the response and predictor units.
 */
export interface IAutoMovieHumanAffineFit {
  /** Intercept, in the response's unit. */
  readonly a: number;

  /** Slope, in response units per predictor unit. */
  readonly b: number;
}
