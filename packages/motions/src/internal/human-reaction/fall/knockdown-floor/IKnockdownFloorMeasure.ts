/**
 * A fold's floor height and ankle/hip offsets at root zero facing +Z.
 */
export interface IKnockdownFloorMeasure {
  /**
   * Root height resting the lowest collider on the floor, metres.
   */
  floor: number;
  /**
   * Mean ankle Z relative to the root, metres.
   */
  ankle: number;
  /**
   * Hip Z relative to the root, metres.
   */
  hips: number;
}
