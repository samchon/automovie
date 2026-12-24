import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { OBSTACLE_PRODUCERS } from "./OBSTACLE_PRODUCERS";

/** Hand an obstacle on to the producer of its kind. */
export function createObstacleArchetype(
  params: AutoMovieArchetypeObstacle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeObstacle.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  return OBSTACLE_PRODUCERS[params.kind](params, seed);
}
