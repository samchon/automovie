import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { STREET_FIXTURE_BANDS } from "./STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "./STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "./STREET_FIXTURE_UNITS";

/** Draw one kind of street fixture with the read model it selects from. */
export function drawStreetFixture(
  params: AutoMovieArchetypeStreetFixture.IParams,
  seed?: number,
): IAutoMovieModelDraw<AutoMovieArchetypeStreetFixture.Dimension> {
  const length = {
    required: true, unit: "m", minimum: 0, maximum: null, open: "minimum",
    source: "Measured fixture length",
  } as const;
  const mass = { ...length, unit: "kg", source: "Weighed fixture" } as const;
  const value: AutoMovieArchetypeStreetFixture.Model | undefined = params.model;
  const { trafficCone, bollard, signPost } = STREET_FIXTURE_MODELS;
  return {
    family: "streetFixture",
    units: STREET_FIXTURE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          trafficCone: {
            limits: { baseHeight: { ...length, maximum: "height", open: "both" } },
            choices: { model: { value, options: trafficCone } },
          },
          bollard: {
            bands: STREET_FIXTURE_BANDS.bollard,
            choices: { model: { value, options: bollard } },
          },
          hydrant: {
            bands: STREET_FIXTURE_BANDS.hydrant,
            limits: { mass, diameter: length },
          },
          lampPost: {
            bands: STREET_FIXTURE_BANDS.lampPost,
            limits: { mass, baseHeight: { ...length, maximum: "height", open: "both" } },
          },
          signPost: {
            bands: STREET_FIXTURE_BANDS.signPost,
            limits: { mass, blankThickness: length },
            choices: { model: { value, options: signPost } },
          },
        },
      },
    },
  };
}
