import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelDimensions,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import type { IStreetFixtureChoices } from "./IStreetFixtureChoices";
import { STREET_FIXTURE_BANDS } from "./STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "./STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "./STREET_FIXTURE_UNITS";

/** Draw one kind of street fixture with the read model it selects from. */
export function drawStreetFixture(
  params: AutoMovieArchetypeStreetFixture.IParams,
  seed?: number,
): IAutoMovieResult<
  IAutoMovieModelDimensions<
    AutoMovieArchetypeStreetFixture.Dimension,
    IStreetFixtureChoices
  >,
  IAutoMovieArchetypeError,
  null
> {
  const value: AutoMovieArchetypeStreetFixture.Model | undefined = params.model;
  const { trafficCone, bollard, signPost } = STREET_FIXTURE_MODELS;
  return AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeStreetFixture.Dimension,
    IStreetFixtureChoices
  >({
    family: "streetFixture",
    units: STREET_FIXTURE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          trafficCone: {
            bands: STREET_FIXTURE_BANDS.trafficCone,
            choices: { model: { value, options: trafficCone } },
          },
          bollard: {
            bands: STREET_FIXTURE_BANDS.bollard,
            choices: { model: { value, options: bollard } },
          },
          hydrant: { bands: STREET_FIXTURE_BANDS.hydrant },
          lampPost: { bands: STREET_FIXTURE_BANDS.lampPost },
          signPost: {
            bands: STREET_FIXTURE_BANDS.signPost,
            choices: { model: { value, options: signPost } },
          },
        },
      },
    },
  });
}
