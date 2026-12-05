/**
 * How far each segment's read points lie from its joint, metres: the
 * segment's surface probes (`IFrame.surface`) and every collider shape's
 * bounding sphere (`humanShapeFramingSphere`), in the segment's own frame.
 */
export interface IHumanArmMotionBoundReach {
  /**
   * The upper arm's, from the shoulder.
   */
  upper: number;

  /**
   * The forearm's, from the elbow.
   */
  lower: number;

  /**
   * The hand's, from the wrist.
   */
  hand: number;
}
