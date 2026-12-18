import type { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareFireHydrant } from "./declareFireHydrant";
import { drawStreetFixture } from "./drawStreetFixture";

/** Draw and compile a fire hydrant. */
export function createFireHydrantArchetype(
  params: AutoMovieArchetypeFireHydrant.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFireHydrant.Affordance,
  AutoMovieArchetypeFireHydrant.Dimension
> {
  const dimensions = drawStreetFixture({ ...params, kind: "hydrant" }, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareFireHydrant(dimensions.value, params.id),
  );
}
