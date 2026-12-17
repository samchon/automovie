import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAgent as ISteerAutoMovieCrowdGeometryAgent } from "./IAgent";

/**
 * An agent's destination: its last goal.
 */
export function finalGoal(
  agent: ISteerAutoMovieCrowdGeometryAgent,
): IAutoMovieVector3 {
  return agent.goal[agent.goal.length - 1]!;
}
