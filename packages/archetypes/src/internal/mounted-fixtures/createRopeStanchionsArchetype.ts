import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { declareObstacleDraw } from "./declareObstacleDraw";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { declareRopeStanchions } from "./declareRopeStanchions";

/** Declare two stanchions with a rope between them. */
export function createRopeStanchionsArchetype(
  params: AutoMovieArchetypeRopeStanchions.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRopeStanchions.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  return declareRopeStanchions(params, declareObstacleDraw({ ...params, kind: "ropeAndPosts" }, seed));
}
