/**
 * A gaze split's shares: the eyes' eccentricity before the head joins, the
 * head and neck's comfortable yaw, flexion and extension, the trunk's yaw,
 * and how the chest and the lumbar spine divide the trunk's yaw.
 */
export interface IHumanGazeShares {
  /**
   * The eyes' share, degrees (`EYES` in `SHARES`).
   */
  eyes: number;

  /**
   * The head and neck's yaw share, degrees (`HEAD.yaw` in `SHARES`).
   */
  head: number;

  /**
   * The head and neck's share looking down, degrees (`HEAD.down`).
   */
  down: number;

  /**
   * The head and neck's share looking up, degrees (`HEAD.up`).
   */
  up: number;

  /**
   * The trunk's yaw share, degrees (`TRUNK`).
   */
  trunk: number;

  /**
   * The chest's share of the trunk's yaw (0.6).
   */
  thoracic: number;

  /**
   * The lumbar spine's share of the trunk's yaw (0.4).
   */
  lumbar: number;
}
