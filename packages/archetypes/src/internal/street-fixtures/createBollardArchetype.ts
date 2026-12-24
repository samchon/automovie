import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { declareBollard } from "./declareBollard";
import { drawStreetFixture } from "./drawStreetFixture";

/** Declare a steel pipe bollard. */
export function createBollardArchetype(
  params: AutoMovieArchetypeBollard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBollard.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  return declareBollard(
    drawStreetFixture({ ...params, kind: "bollard" }, seed),
    params,
  );
}
