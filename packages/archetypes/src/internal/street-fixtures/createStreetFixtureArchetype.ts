import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareBollard } from "./declareBollard";
import { declareFireHydrant } from "./declareFireHydrant";
import { declareLampPost } from "./declareLampPost";
import { declareSignPost } from "./declareSignPost";
import { declareTrafficCone } from "./declareTrafficCone";
import { drawStreetFixture } from "./drawStreetFixture";

/** Draw and compile the street fixture a recipe names. */
export function createStreetFixtureArchetype(
  params: AutoMovieArchetypeStreetFixture.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStreetFixture.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const dimensions = drawStreetFixture(params, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeStreetFixture.Affordance,
    AutoMovieArchetypeStreetFixture.Dimension
  >(
    {
      trafficCone: declareTrafficCone,
      bollard: declareBollard,
      hydrant: declareFireHydrant,
      lampPost: declareLampPost,
      signPost: declareSignPost,
    }[params.kind](dimensions.value, params.id),
  );
}
