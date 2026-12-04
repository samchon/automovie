import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeObstacle } from "../../architecture/AutoMovieArchetypeObstacle";

/** Read a saved obstacle recipe and call the corresponding fixed producer. */
export function createObstacleArchetype(
  params: AutoMovieArchetypeObstacle.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeObstacle.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  const kind: AutoMovieArchetypeObstacle.Kind = params.kind;
  return AutoMovieArchetypeObstacle.PRODUCERS[kind](params, seed);
}
