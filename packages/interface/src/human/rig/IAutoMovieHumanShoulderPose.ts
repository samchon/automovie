/**
 * Glenohumeral joint, degrees. The bounds are the clinical shoulder-complex
 * ranges, which include the girdle's share; girdle fields add on top, so
 * combined poses can exceed what a person reaches.
 */
export interface IAutoMovieHumanShoulderPose {
  /**
   * Forward elevation 170.4 (measured), extension 60 (AAOS).
   *
   * Accepted range [-60, 170.4].
   */
  flexion?: number;

  /**
   * Sideways elevation 180, adduction across the body 40 (AAOS).
   *
   * Accepted range [-40, 180].
   */
  abduction?: number;

  /**
   * External rotation 90, internal rotation 70 (recalled, Greene and Heckman
   * 1994).
   *
   * Accepted range [-70, 90].
   */
  rotation?: number;
}
