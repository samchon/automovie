/**
 * Lumbar spine, L1 to S1, degrees (convention split of the recalled
 * thoracolumbar totals).
 */
export interface IAutoMovieHumanLumbarPose {
  /**
   * Forward bend 50, backward bend 15.
   *
   * Accepted range [-15, 50].
   */
  flexion?: number;

  /**
   * Side bend, 20 each way; positive toward the person's left.
   *
   * Accepted range [-20, 20].
   */
  lateralFlexion?: number;

  /**
   * Axial rotation, 5 each way; positive turns the front toward the left.
   *
   * Accepted range [-5, 5].
   */
  rotation?: number;
}
