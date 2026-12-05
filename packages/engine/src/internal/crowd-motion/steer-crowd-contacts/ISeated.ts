import type { IAgent as ISteerAutoMovieCrowdGeometryAgent } from "../steer-auto-movie-crowd-geometry/IAgent";

/**
 * An agent with its index in the stacked state's canonical order.
 */
export interface ISeated {
  agent: ISteerAutoMovieCrowdGeometryAgent;
  slot: number;
}
