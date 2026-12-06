/**
 * One lesser toe (second to fifth) proximal to distal, degrees (recalled,
 * Greene and Heckman 1994; abduction a convention). Flexion curls the toe
 * toward the sole; negative flexion is extension.
 */
export interface IAutoMovieHumanToePose {
  /**
   * Metatarsophalangeal flexion 40, extension 40.
   *
   * Accepted range [-40, 40].
   */
  mtpFlexion?: number;

  /**
   * Metatarsophalangeal abduction away from the second toe's line (the second
   * toe: toward the fifth), 10 each way.
   *
   * Accepted range [-10, 10].
   */
  mtpAbduction?: number;

  /**
   * Proximal interphalangeal flexion, 0 to 35.
   *
   * Accepted range [0, 35].
   */
  pipFlexion?: number;

  /**
   * Distal interphalangeal flexion, 0 to 60.
   *
   * Accepted range [0, 60].
   */
  dipFlexion?: number;
}
