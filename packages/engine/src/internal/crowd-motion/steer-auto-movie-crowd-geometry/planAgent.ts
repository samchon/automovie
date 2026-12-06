import type { IAutoMovieCrowdAgent, IAutoMovieVector3 } from "@automovie/interface";

import type { IAgent as ISteerAutoMovieCrowdGeometryAgent } from "./IAgent";
import { isPath } from "./isPath";

export function planAgent(
  input: IAutoMovieCrowdAgent,
  index: number,
): ISteerAutoMovieCrowdGeometryAgent {
  const goal: IAutoMovieCrowdAgent["goal"] = input.goal;
  const waypoints: readonly IAutoMovieVector3[] = isPath(goal)
    ? goal
    : [goal];
  const [first, ...remaining] = waypoints;
  if (first === undefined)
    throw new Error(`steerAutoMovieCrowd: agent ${index} has no goal`);
  return { ...input, goal: [first, ...remaining] };
}
