/*
 * The obstacles an authored footing places across one straight trajectory leg: its
 * poles as rails and the gaps between its planes as ditches.
 */
/**
 * One obstacle on the leg's line.
 */
export interface IEquineObstacleObstacle {
  /**
   * Trajectory distance where it begins, metres.
   */
  from: number;
  /**
   * Trajectory distance where it ends, metres.
   */
  to: number;
  /**
   * Its top above the ground, metres; zero for a ditch.
   */
  top: number;
}
