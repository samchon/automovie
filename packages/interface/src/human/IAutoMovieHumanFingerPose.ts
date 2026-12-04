/**
 * One finger's joints proximal to distal, degrees. Flexion carries the tip
 * toward the palm; AAOS flexion norms with extension 0 (Richard and Parry).
 */
export interface IAutoMovieHumanFingerPose {
  /**
   * Metacarpophalangeal flexion, 0 to 80.
   *
   * Accepted range [0, 80].
   */
  mcpFlexion?: number;

  /**
   * Metacarpophalangeal abduction away from the middle finger (the middle
   * finger: toward the thumb), 20 each way (convention).
   *
   * Accepted range [-20, 20].
   */
  mcpAbduction?: number;

  /**
   * Proximal interphalangeal flexion, 0 to 90.
   *
   * Accepted range [0, 90].
   */
  pipFlexion?: number;

  /**
   * Distal interphalangeal flexion, 0 to 65.
   *
   * Accepted range [0, 65].
   */
  dipFlexion?: number;
}
