import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { declareHighJump } from "./declareHighJump";

/** Declare a high jump's or a pole vault's apparatus. */
export function createHighJumpArchetype(
  params: AutoMovieArchetypeHighJump.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHighJump.Affordance,
  AutoMovieArchetypeHighJump.Dimension
> {
  return declareHighJump({
    family: "highJump",
    units: AutoMovieArchetypeHighJump.UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
    choices: {
      kind: {
        value: params.kind ?? "highJump",
        options: {
          highJump: { bands: AutoMovieArchetypeHighJump.BANDS.highJump },
          poleVault: { bands: AutoMovieArchetypeHighJump.BANDS.poleVault },
        },
      },
    },
  }, params);
}
