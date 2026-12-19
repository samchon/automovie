import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { declareHighJump } from "./declareHighJump";

/** Draw and compile a high jump's or a pole vault's apparatus. */
export function createHighJumpArchetype(
  params: AutoMovieArchetypeHighJump.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHighJump.Affordance,
  AutoMovieArchetypeHighJump.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeHighJump.Dimension,
    { kind: AutoMovieArchetypeHighJump.Kind }
  >({
    family: "highJump",
    units: AutoMovieArchetypeHighJump.UNITS,
    seed,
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareHighJump(dimensions.value, params.id),
  );
}
