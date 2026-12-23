/**
 * The share of the arriving sound energy that a surface keeps, for each of
 * several bands: 0 reflects all of it and 1 none, as an open window.
 *
 * It belongs to a surface as it is built, and not to a substance: the same cloth
 * absorbs more in folds before a wall than flat on it. Measured for sound that
 * arrives from every side, in a reverberation room.
 */
export interface IAutoMovieSoundAbsorption {
  /**
   * The bands by rising frequency.
   *
   * @minItems 1
   */
  bands: readonly IAutoMovieSoundAbsorption.IBand[];
}

/** Members of the absorption of a surface. */
export namespace IAutoMovieSoundAbsorption {
  /** The share of one band. */
  export interface IBand {
    /**
     * Centre frequency in hertz, above the centre before it.
     *
     * @exclusiveMinimum 0
     */
    hz: number;

    /**
     * Share of the energy that does not come back.
     *
     * @minimum 0
     * @maximum 1
     */
    absorption: number;
  }
}
