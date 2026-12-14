import type {
  IAutoMovieChainBone,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * Completed ordered admission and the shared lower prefix; no effector frame is
 * assembled here.
 */
export interface IReading {
  /**
   * Fresh lower world frame composed from the admitted last articulations.
   */
  lower: IAutoMovieChainBone;

  /**
   * Last end quaternion, after every end duplicate was admitted in order.
   */
  endArticulation: IAutoMovieQuaternion | undefined;
}
