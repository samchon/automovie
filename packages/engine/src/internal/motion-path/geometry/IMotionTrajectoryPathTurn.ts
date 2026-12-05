/**
 * A circular row, placed by the archetype trajectory's closed form.
 */
export interface IMotionTrajectoryPathTurn {
  type: "turn";

  /** 1 for a left turn, -1 for a right one, relative to travel. */
  side: number;

  /** The radius, metres. */
  radius: number;
}
