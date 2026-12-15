/**
 * A laid transport.
 */
export interface IHumanArmTrajectoryLayLaid {
  /**
   * Each waypoint's progress along this transport.
   */
  ratios: number[];
  /**
   * The original joint arc's speed bound in metres per second, or zero
   * when the enclosing trajectory already supplies the bound.
   */
  pace: number;
  /**
   * The transport follows a straight wrist path in the carrier frame.
   */
  effector: boolean;
}
