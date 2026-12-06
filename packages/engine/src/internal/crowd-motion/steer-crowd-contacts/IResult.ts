import type { IAutoMovieCrowdAgent } from "@automovie/interface";

/**
 * The pass's readings.
 */
export interface IResult {
  /**
   * Each given agent's first arrival, seconds; null when it never arrives.
   */
  arrival: IAutoMovieCrowdAgent.ITrajectory["arrival"][];

  /**
   * The contacts, in the order they are confirmed.
   */
  contacts: IAutoMovieCrowdAgent.IContact[];
}
