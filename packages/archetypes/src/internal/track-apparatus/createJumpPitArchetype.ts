import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { declareJumpPit } from "./declareJumpPit";

/** Draw and compile a long jump's board and pit. */
export function createJumpPitArchetype(
  params: AutoMovieArchetypeJumpPit.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeJumpPit.Affordance,
  AutoMovieArchetypeJumpPit.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeJumpPit.Dimension>({
      family: "jumpPit",
      units: AutoMovieArchetypeJumpPit.UNITS,
      seed,
      fixed: params,
      bands: AutoMovieArchetypeJumpPit.BANDS,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareJumpPit(dimensions.value, params.id),
  );
}
