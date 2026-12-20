import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";
import { STARTING_BLOCK_MODELS } from "./STARTING_BLOCK_MODELS";
import { STARTING_BLOCK_UNITS } from "./STARTING_BLOCK_UNITS";
import { declareStartingBlock } from "./declareStartingBlock";

/** Declare a sprinter's starting block. */
export function createStartingBlockArchetype(
  params: AutoMovieArchetypeStartingBlock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStartingBlock.Affordance,
  AutoMovieArchetypeStartingBlock.Dimension
> {
  return declareStartingBlock({
    family: "startingBlock",
    units: STARTING_BLOCK_UNITS,
    seed,
    fixed: params,
    limits: {
      spacing: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measured spacing of the selected equipment" },
      angle: { unit: "degrees", minimum: 0, maximum: 90, required: true, source: "Footplate tilt from horizontal" },
      setback: { unit: "m", minimum: 0, maximum: null, required: true, source: "Measured setback of the selected equipment" },
    },
    choices: {
      model: {
        value: params.model,
        options: {
          "PBS-01": { figures: STARTING_BLOCK_MODELS["PBS-01"] },
          "PBS15-02-W": { figures: STARTING_BLOCK_MODELS["PBS15-02-W"] },
        },
      },
    },
  }, params);
}
