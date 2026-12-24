import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import type { AutoMovieArchetypeSandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";
import { declareObstacleDraw } from "./declareObstacleDraw";
import { declareSandbag } from "./declareSandbag";

/** Declare a filled sandbag. */
export function createSandbagArchetype(
  params: AutoMovieArchetypeSandbag.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSandbag.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  return declareSandbag(
    params,
    declareObstacleDraw({ ...params, kind: "sandbag" }, seed),
  );
}
