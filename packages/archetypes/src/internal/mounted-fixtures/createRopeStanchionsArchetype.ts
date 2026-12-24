import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import type { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { declareObstacleDraw } from "./declareObstacleDraw";
import { declareRopeStanchions } from "./declareRopeStanchions";

/** Declare two stanchions with a rope between them. */
export function createRopeStanchionsArchetype(
  params: AutoMovieArchetypeRopeStanchions.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRopeStanchions.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  return declareRopeStanchions(
    params,
    declareObstacleDraw({ ...params, kind: "ropeAndPosts" }, seed),
  );
}
