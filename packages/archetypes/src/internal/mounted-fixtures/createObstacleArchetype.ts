import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeObstacle } from "../../architecture/AutoMovieArchetypeObstacle";
import { OBSTACLE_PRODUCERS } from "./OBSTACLE_PRODUCERS";

/** Read a saved obstacle recipe and call the corresponding fixed producer. */
export function createObstacleArchetype(
  params: AutoMovieArchetypeObstacle.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeObstacle.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  const kind: AutoMovieArchetypeObstacle.Kind = params.kind;
  return OBSTACLE_PRODUCERS[kind](params, seed);
}
