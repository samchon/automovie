import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";

/*
 * A stretch of the trajectory over which one read holds, from its first second
 * to its last.
 */
export interface IHumanReachTrajectoryHold {
  from: number;
  to: number;
  read: HumanReachTrajectoryRead;

  /*
   * The progress of the move into this hold over its share of time;
   * minimum-jerk when absent.
   */
  progress?: (share: number) => number;
}
