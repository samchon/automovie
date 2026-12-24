/** Curl of the hair as the coil that a free hair winds. */
export interface IAutoMovieHumanHairCoil {
  /**
   * Diameter of the coil across its axis, millimetres.
   *
   * @minimum 1
   * @maximum 200
   */
  diameterMm: number;

  /**
   * Way along its axis that one turn takes, millimetres.
   *
   * @minimum 1
   * @maximum 500
   */
  pitchMm: number;
}
