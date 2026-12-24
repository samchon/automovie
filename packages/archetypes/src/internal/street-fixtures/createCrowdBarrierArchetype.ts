import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { declareObstacleDraw } from "../mounted-fixtures/declareObstacleDraw";
import { declareCrowdBarrier } from "./declareCrowdBarrier";

/** Declare a steel crowd barrier. */
export function createCrowdBarrierArchetype(
  params: AutoMovieArchetypeCrowdBarrier.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrowdBarrier.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  return declareCrowdBarrier(
    params,
    declareObstacleDraw({ ...params, kind: "crowdBarrier" }, seed),
  );
}
