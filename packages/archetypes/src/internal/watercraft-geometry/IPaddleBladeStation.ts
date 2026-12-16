/**
 * One outline station along a paddle blade.
 */
export interface IPaddleBladeStation {
  /**
   * The station's share of the blade's length from the shoulder, 0 to 1.
   *
   * @minimum 0
   * @maximum 1
   */
  u: number;

  /** The blade's half-width there, metres. */
  radius: number;

  /** The centre ridge's height there, metres. */
  rise: number;
}
