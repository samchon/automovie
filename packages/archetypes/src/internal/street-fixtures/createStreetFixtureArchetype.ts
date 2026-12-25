import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { createBollardArchetype } from "./createBollardArchetype";
import { createFireHydrantArchetype } from "./createFireHydrantArchetype";
import { createLampPostArchetype } from "./createLampPostArchetype";
import { createSignPostArchetype } from "./createSignPostArchetype";
import { createTrafficConeArchetype } from "./createTrafficConeArchetype";

/** Declare the street fixture a recipe names. */
export function createStreetFixtureArchetype(
  params: AutoMovieArchetypeStreetFixture.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStreetFixture.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  switch (params.kind) {
    case "trafficCone":
      return createTrafficConeArchetype(params, seed);
    case "bollard":
      return createBollardArchetype(params, seed);
    case "hydrant":
      return createFireHydrantArchetype(params, seed);
    case "lampPost":
      return createLampPostArchetype(params, seed);
    case "signPost":
      return createSignPostArchetype(params, seed);
  }
}
