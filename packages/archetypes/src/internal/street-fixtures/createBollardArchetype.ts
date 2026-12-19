import type { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareBollard } from "./declareBollard";
import { drawStreetFixture } from "./drawStreetFixture";

/** Draw and compile a steel pipe bollard. */
export function createBollardArchetype(
  params: AutoMovieArchetypeBollard.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBollard.Affordance,
  AutoMovieArchetypeBollard.Dimension
> {
  const dimensions = drawStreetFixture({ ...params, kind: "bollard" }, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBollard(dimensions.value, params.id),
  );
}
