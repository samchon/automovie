import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { declareObstacleDraw } from "./declareObstacleDraw";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import { declareCrosstie } from "./declareCrosstie";

/** Declare a timber railway crosstie. */
export function createCrosstieArchetype(
  params: AutoMovieArchetypeCrosstie.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrosstie.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  return declareCrosstie(params, declareObstacleDraw({ ...params, kind: "crosstie" }, seed));
}
