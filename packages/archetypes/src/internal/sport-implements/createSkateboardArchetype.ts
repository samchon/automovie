import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { SKATEBOARD_BANDS } from "./SKATEBOARD_BANDS";
import { SKATEBOARD_MODELS } from "./SKATEBOARD_MODELS";
import { SKATEBOARD_UNITS } from "./SKATEBOARD_UNITS";
import { declareSkateboard } from "./declareSkateboard";

/** Draw and compile a skateboard. */
export function createSkateboardArchetype(
  params: AutoMovieArchetypeSkateboard.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSkateboard.Affordance,
  AutoMovieArchetypeSkateboard.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSkateboard.Dimension,
    { model: AutoMovieArchetypeSkateboard.Model }
  >({
    family: "skateboard",
    units: SKATEBOARD_UNITS,
    seed,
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSkateboard(dimensions.value, params.id),
  );
}
