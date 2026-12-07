import type { IAdvance } from "./IAdvance";

/**
 * The aid's trajectory: when the body is ready and each advance after it.
 */
export interface ITrajectory {
  /**
   * Seconds from the action's start of the opening stance that settles the
   * grip, a quarter of the first station's time; the first advance begins
   * then.
   */
  ready: number;

  /**
   * Each aid advance in order.
   */
  moves: readonly IAdvance[];
}
