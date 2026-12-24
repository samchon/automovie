/** Sampling density for construction inspection polylines. */
export namespace IAutoMovieSampleConstructionCurves {
  /**
   * Sampling density for construction inspection. Sample coordinates are
   * returned in construction-frame metres.
   */
  export interface IOptions {
    /**
     * Uniform ring sample count on [0, 2π), a safe integer of at least eight
     * and a multiple of four.
     *
     * @minimum 8
     * @type int64
     * @maximum 9007199254740991
     */
    phases: number;

    /**
     * Positive safe integer subdivisions between consecutive principal stations
     * or retained bounds.
     *
     * @exclusiveMinimum 0
     * @type int64
     * @maximum 9007199254740991
     */
    steps: number;
  }
}
