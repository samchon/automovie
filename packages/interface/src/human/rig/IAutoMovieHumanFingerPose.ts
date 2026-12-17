/**
 * One finger's joints proximal to distal, degrees. Flexion carries the tip
 * toward the palm; AAOS flexion norms with extension 0 (Richard and Parry).
 */
export interface IAutoMovieHumanFingerPose {
  /**
   * Metacarpophalangeal flexion, 0 to 80.
   *
   * @minimum 0
   * @maximum 80
   */
  mcpFlexion?: number;

  /**
   * Metacarpophalangeal abduction away from the middle finger (the middle
   * finger: toward the thumb), 20 each way (convention).
   *
   * @minimum -20
   * @maximum 20
   */
  mcpAbduction?: number;

  /**
   * Proximal interphalangeal flexion, 0 to 90.
   *
   * @minimum 0
   * @maximum 90
   */
  pipFlexion?: number;

  /**
   * Distal interphalangeal flexion, 0 to 65.
   *
   * @minimum 0
   * @maximum 65
   */
  dipFlexion?: number;
}
