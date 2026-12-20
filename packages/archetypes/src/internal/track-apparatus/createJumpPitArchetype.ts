import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { declareJumpPit } from "./declareJumpPit";

/** Declare a long jump's board and pit. */
export function createJumpPitArchetype(
  params: AutoMovieArchetypeJumpPit.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJumpPit.Affordance,
  AutoMovieArchetypeJumpPit.Dimension
> {
  return declareJumpPit({
      family: "jumpPit",
      units: AutoMovieArchetypeJumpPit.UNITS,
      seed,
      limits: {
        reach: { unit: "m", required: true, minimum: 10, maximum: null, source: "World Athletics TR29.4, board to far end of landing area" },
        mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
      },
      fixed: params,
      bands: AutoMovieArchetypeJumpPit.BANDS,
    }, params);
}
