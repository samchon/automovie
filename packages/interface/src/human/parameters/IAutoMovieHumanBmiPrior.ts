/** Survey covariates when stature and body mass index are known. */
export interface IAutoMovieHumanBmiPrior {
  /** Derive mass from stature and body mass index. */
  readonly type: "bmi";
  /**
   * Age in completed years for the survey support check.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  readonly ageYears: number;
  /**
   * Positive body mass index in kg/m².
   *
   * @exclusiveMinimum 0
   */
  readonly bmi: number;
  readonly massKg?: never;
}
