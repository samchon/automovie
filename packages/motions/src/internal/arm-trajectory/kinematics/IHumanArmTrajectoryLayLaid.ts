/**
 * A laid transport.
 */
export interface IHumanArmTrajectoryLayLaid {
  /**
   * Each waypoint's progress along this transport.
   */
  ratios: number[];
  /**
   * The original joint arc's speed bound, metres per second.
   */
  pace: number;
  /**
   * The transport follows a straight wrist path in the carrier frame.
   */
  effector: boolean;
}
