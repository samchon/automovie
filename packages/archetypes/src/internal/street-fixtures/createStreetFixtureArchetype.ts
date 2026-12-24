import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { declareBollard } from "./declareBollard";
import { declareFireHydrant } from "./declareFireHydrant";
import { declareLampPost } from "./declareLampPost";
import { declareSignPost } from "./declareSignPost";
import { declareTrafficCone } from "./declareTrafficCone";
import { drawStreetFixture } from "./drawStreetFixture";

/** Declare the street fixture a recipe names. */
export function createStreetFixtureArchetype(
  params: AutoMovieArchetypeStreetFixture.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStreetFixture.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  return {
    trafficCone: declareTrafficCone,
    bollard: declareBollard,
    hydrant: declareFireHydrant,
    lampPost: declareLampPost,
    signPost: declareSignPost,
  }[params.kind](drawStreetFixture(params, seed), params);
}
