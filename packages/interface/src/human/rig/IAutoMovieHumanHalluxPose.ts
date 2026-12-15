/**
 * Big toe proximal to distal, degrees. Flexion curls the toe toward the sole;
 * negative flexion is extension, lifting it.
 */
export interface IAutoMovieHumanHalluxPose {
  /**
   * Metatarsophalangeal flexion 45, extension 70 (AAOS).
   *
   * Accepted range [-70, 45].
   */
  mtpFlexion?: number;

  /**
   * Metatarsophalangeal abduction away from the second toe, 15 each way
   * (convention).
   *
   * Accepted range [-15, 15].
   */
  mtpAbduction?: number;

  /**
   * Interphalangeal flexion, 0 to 90 (recalled, Greene and Heckman 1994).
   *
   * Accepted range [0, 90].
   */
  ipFlexion?: number;
}
