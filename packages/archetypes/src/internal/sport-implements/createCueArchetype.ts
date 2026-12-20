import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { CUE_BANDS } from "./CUE_BANDS";
import { CUE_BUTTS } from "./CUE_BUTTS";
import { CUE_SHAFTS } from "./CUE_SHAFTS";
import { CUE_UNITS } from "./CUE_UNITS";
import { declareCue } from "./declareCue";

/** Declare a two-piece pool cue. */
export function createCueArchetype(
  params: AutoMovieArchetypeCue.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCue.Affordance,
  AutoMovieArchetypeCue.Dimension
> {
  return declareCue({
    family: "cue",
    units: CUE_UNITS,
    seed,
    fixed: { length: params.length, mass: params.mass },
    bands: CUE_BANDS,
    choices: {
      buttSize: {
        value: params.buttSize,
        options: {
          standard: { figures: CUE_BUTTS.standard },
          skinny: { figures: CUE_BUTTS.skinny },
          average: { figures: CUE_BUTTS.average },
        },
      },
      shaft: {
        value: params.shaft,
        options: {
          "11.5mm": { figures: CUE_SHAFTS["11.5mm"] },
          "12mm": { figures: CUE_SHAFTS["12mm"] },
          "12.5mm": { figures: CUE_SHAFTS["12.5mm"] },
          "13mm": { figures: CUE_SHAFTS["13mm"] },
        },
      },
    },
  }, params);
}
