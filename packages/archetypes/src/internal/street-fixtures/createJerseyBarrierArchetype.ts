import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { declareObstacleDraw } from "../mounted-fixtures/declareObstacleDraw";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeJerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { declareJerseyBarrier } from "./declareJerseyBarrier";

/** Declare a concrete road barrier. */
export function createJerseyBarrierArchetype(
  params: AutoMovieArchetypeJerseyBarrier.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJerseyBarrier.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  return declareJerseyBarrier(params, declareObstacleDraw({ ...params, kind: "jerseyBarrier" }, seed));
}
