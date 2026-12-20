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
        mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
      },
      fixed: params,
      bands: AutoMovieArchetypeJumpPit.BANDS,
    }, params);
}
