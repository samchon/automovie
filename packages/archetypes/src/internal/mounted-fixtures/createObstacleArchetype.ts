import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeObstacle } from "../../architecture/AutoMovieArchetypeObstacle";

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
