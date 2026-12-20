import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { SKATEBOARD_BANDS } from "./SKATEBOARD_BANDS";
import { SKATEBOARD_MODELS } from "./SKATEBOARD_MODELS";
import { SKATEBOARD_UNITS } from "./SKATEBOARD_UNITS";
import { declareSkateboard } from "./declareSkateboard";

/** Declare a skateboard. */
export function createSkateboardArchetype(
  params: AutoMovieArchetypeSkateboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSkateboard.Affordance,
  AutoMovieArchetypeSkateboard.Dimension
> {
  return declareSkateboard({
    family: "skateboard",
    units: SKATEBOARD_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
    bands: SKATEBOARD_BANDS,
    choices: {
      model: {
        value: params.model,
        options: {
          "7.75x31.75": { figures: SKATEBOARD_MODELS["7.75x31.75"] },
          "8.5x33.5": { figures: SKATEBOARD_MODELS["8.5x33.5"] },
        },
      },
    },
  }, params);
}
