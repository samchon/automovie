import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";
import { STARTING_BLOCK_BANDS } from "./STARTING_BLOCK_BANDS";
import { STARTING_BLOCK_MODELS } from "./STARTING_BLOCK_MODELS";
import { STARTING_BLOCK_UNITS } from "./STARTING_BLOCK_UNITS";
import { declareStartingBlock } from "./declareStartingBlock";

/** Draw and compile a sprinter's starting block. */
export function createStartingBlockArchetype(
  params: AutoMovieArchetypeStartingBlock.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStartingBlock.Affordance,
  AutoMovieArchetypeStartingBlock.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeStartingBlock.Dimension,
    { model: AutoMovieArchetypeStartingBlock.Model }
  >({
    family: "startingBlock",
    units: STARTING_BLOCK_UNITS,
    seed,
    fixed: params,
    bands: STARTING_BLOCK_BANDS,
    choices: {
      model: {
        value: params.model,
        options: {
          "PBS-01": { figures: STARTING_BLOCK_MODELS["PBS-01"] },
          "PBS15-02-W": { figures: STARTING_BLOCK_MODELS["PBS15-02-W"] },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStartingBlock(dimensions.value, params.id),
  );
}
