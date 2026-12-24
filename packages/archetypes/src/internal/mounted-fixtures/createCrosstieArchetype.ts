import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { declareCrosstie } from "./declareCrosstie";
import { declareObstacleDraw } from "./declareObstacleDraw";

/** Declare a timber railway crosstie. */
export function createCrosstieArchetype(
  params: AutoMovieArchetypeCrosstie.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrosstie.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  return declareCrosstie(
    params,
    declareObstacleDraw({ ...params, kind: "crosstie" }, seed),
  );
}
