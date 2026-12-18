import type { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareTrafficCone } from "./declareTrafficCone";
import { drawStreetFixture } from "./drawStreetFixture";

/** Draw and compile a traffic cone. */
export function createTrafficConeArchetype(
  params: AutoMovieArchetypeTrafficCone.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTrafficCone.Affordance,
  AutoMovieArchetypeTrafficCone.Dimension
> {
  const dimensions = drawStreetFixture(
    { ...params, kind: "trafficCone" },
    seed,
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareTrafficCone(dimensions.value, params.id),
  );
}
