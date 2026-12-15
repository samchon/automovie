/**
 * Lower cervical spine, C2 to C7, degrees: the AAOS cervical totals less the
 * two cranio-vertebral joints.
 */
export interface IAutoMovieHumanCervicalPose {
  /**
   * Forward bend 35, backward bend 30.
   *
   * Accepted range [-30, 35].
   */
  flexion?: number;

  /**
   * Side bend, 40 each way; positive toward the person's left.
   *
   * Accepted range [-40, 40].
   */
  lateralFlexion?: number;

  /**
   * Axial rotation, 20 each way; positive turns the face toward the left.
   *
   * Accepted range [-20, 20].
   */
  rotation?: number;
}
