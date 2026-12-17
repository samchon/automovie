import type { IAdvance } from "./IAdvance";

/**
 * The aid's trajectory: when the body is ready and each advance after it.
 */
export interface ITrajectory {
  /**
   * Seconds until the first advance. A measured cuff insertion sets this
   * opening. Other tracks start after a quarter of the first station.
   */
  ready: number;

  /**
   * Each aid advance in order.
   */
  moves: readonly IAdvance[];
}
