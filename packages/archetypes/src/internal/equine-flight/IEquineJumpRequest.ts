import type { IEquineObstacleObstacle } from "./IEquineObstacleObstacle";

/**
 * An admitted jump before its flight is planned.
 */
export interface IEquineJumpRequest {
  /**
   * Zero-based leg index.
   */
  index: number;
  /**
   * Trajectory distance of the leg's start, metres.
   */
  start: number;
  /**
   * Trajectory distance of the leg's end, metres.
   */
  end: number;
  /**
   * Authored clearance, metres.
   */
  clearance: number;
  /**
   * The obstacles, ordered along the leg.
   */
  obstacles: readonly IEquineObstacleObstacle[];
}
