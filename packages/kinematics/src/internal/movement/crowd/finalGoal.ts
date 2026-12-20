import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAgent } from "./IAgent";

/**
 * An agent's destination: its last goal.
 */
export function finalGoal(
  agent: IAgent,
): IAutoMovieVector3 {
  return agent.goal[agent.goal.length - 1]!;
}
