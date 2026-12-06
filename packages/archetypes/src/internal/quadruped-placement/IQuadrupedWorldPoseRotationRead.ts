/**
 * Where one jointed bone's parent-local rotation is read from: its own and its
 * parent's places in the shared skeleton's bone order.
 */
export interface IQuadrupedWorldPoseRotationRead {
  /**
   * The bone's place in the skeleton's bone order.
   */
  index: number;
  /**
   * Its parent's place in the skeleton's bone order.
   */
  parent: number;
}
