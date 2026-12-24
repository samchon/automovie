import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { declareFireHydrant } from "./declareFireHydrant";
import { drawStreetFixture } from "./drawStreetFixture";

/** Declare a fire hydrant. */
export function createFireHydrantArchetype(
  params: AutoMovieArchetypeFireHydrant.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireHydrant.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  return declareFireHydrant(
    drawStreetFixture({ ...params, kind: "hydrant" }, seed),
    params,
  );
}
