/**
 * A segment's deepest probe in one shape: `short` is how far, millimetres, it
 * lies below what it may (negative when clear).
 */
export interface IPair {
  /**
   * The segment's deepest probe.
   */
  probe: number;

  /**
   * The shape, by index in the frame.
   */
  shape: number;

  /**
   * How far the probe lies below what it may, millimetres.
   */
  short: number;

  /**
   * Whether the pair is a declared rest (`HumanArmTrajectoryModel.IRest`).
   */
  rested: boolean;
}
