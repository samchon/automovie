/** Survey covariates for a known body mass. */
export interface IAutoMovieHumanMassPrior {
  /** Use the measured mass rather than deriving it from stature. */
  readonly type: "mass";
  /**
   * Age in completed years for the survey support check.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  readonly ageYears: number;
  /**
   * Positive measured body mass in kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly massKg: number;
  readonly bmi?: never;
}
