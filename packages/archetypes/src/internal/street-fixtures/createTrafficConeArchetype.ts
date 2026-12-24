import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import type { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { declareTrafficCone } from "./declareTrafficCone";
import { drawStreetFixture } from "./drawStreetFixture";

/** Declare a traffic cone. */
export function createTrafficConeArchetype(
  params: AutoMovieArchetypeTrafficCone.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTrafficCone.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  return declareTrafficCone(
    drawStreetFixture({ ...params, kind: "trafficCone" }, seed),
    params,
  );
}
