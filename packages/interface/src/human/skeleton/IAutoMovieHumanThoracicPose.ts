/**
 * Thoracic spine, T1 to T12, degrees (convention split of the recalled
 * thoracolumbar totals).
 */
export interface IAutoMovieHumanThoracicPose {
  /**
   * Forward bend 30, backward bend 10.
   *
   * @minimum -10
   * @maximum 30
   */
  flexion?: number;

  /**
   * Side bend, 15 each way; positive toward the person's left.
   *
   * @minimum -15
   * @maximum 15
   */
  lateralFlexion?: number;

  /**
   * Axial rotation, 40 each way; positive turns the front toward the left.
   *
   * @minimum -40
   * @maximum 40
   */
  rotation?: number;
}
