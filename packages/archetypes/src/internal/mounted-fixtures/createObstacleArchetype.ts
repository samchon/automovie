import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { OBSTACLE_PRODUCERS } from "./OBSTACLE_PRODUCERS";

/** Dispatch the geometry. Each producer shares the same compiler choice table. */
export function createObstacleArchetype(
  params: AutoMovieArchetypeObstacle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeObstacle.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  return OBSTACLE_PRODUCERS[params.kind](params, seed);
}
