/**
 * Authorable inflamed spot field, sampled on the rest surface like freckles but
 * concentrated on the face and, less, the upper chest and back.
 */
export interface IAutoMovieHumanAcne {
  /**
   * Expected spots per square centimetre of rest surface on the face, 0 to 10.
   *
   * @minimum 0
   * @maximum 10
   */
  density: number;

  /**
   * Maximum inflamed spot diameter in rest-surface millimetres, 3 to 10.
   *
   * @minimum 3
   * @maximum 10
   */
  diameterMm: number;

  /**
   * Redness coverage, 0 to 1; spots are drawn as colour only, without papule
   * relief or a silhouette-shape control.
   *
   * @minimum 0
   * @maximum 1
   */
  severity: number;
}
