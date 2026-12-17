/** Empirical support of a stature and mass model in one working database. */
export interface IHumanSurveySupport {
  /** Earliest and latest represented ages in completed years. */
  readonly age: readonly [number, number];
  /** Empty age cells inside that span. */
  readonly excluded?: readonly number[];
  /**
   * Mean standing height in mm.
   *
   * @exclusiveMinimum 0
   */
  readonly stature: number;
  /**
   * Mean mass in kg.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;
  /** Least-squares mass slope in kg per mm of stature. */
  readonly slope: number;
  /**
   * Population RMS deviation of height in mm.
   *
   * @exclusiveMinimum 0
   */
  readonly statureRms: number;
  /**
   * Population RMS mass residual in kg.
   *
   * @exclusiveMinimum 0
   */
  readonly residualRms: number;
  /**
   * Inscribed disk radius in standardized size coordinates.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;
  /**
   * Number of rows in the working population.
   *
   * @type int64
   * @minimum 1
   */
  readonly samples: number;
  /**
   * Count of held-out predictions eligible for the error summary.
   *
   * @type int64
   * @minimum 1
   */
  readonly validation: number;
}
