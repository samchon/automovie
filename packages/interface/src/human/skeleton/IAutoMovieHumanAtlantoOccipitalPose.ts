/**
 * Atlanto-occipital joint, skull on C1, degrees (recalled, White and Panjabi
 * 1990).
 */
export interface IAutoMovieHumanAtlantoOccipitalPose {
  /**
   * Nod: chin-in flexion 10, chin-up extension 15.
   *
   * Accepted range [-15, 10].
   */
  flexion?: number;

  /**
   * Head tilt, 5 each way; positive toward the person's left.
   *
   * Accepted range [-5, 5].
   */
  lateralFlexion?: number;
}
