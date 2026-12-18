import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { BALANCE_BEAM_BANDS } from "./BALANCE_BEAM_BANDS";
import { BALANCE_BEAM_UNITS } from "./BALANCE_BEAM_UNITS";
import { declareBalanceBeam } from "./declareBalanceBeam";

/** Draw and compile a competition balance beam. */
export function createBalanceBeamArchetype(
  params: AutoMovieArchetypeBalanceBeam.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBalanceBeam.Affordance,
  AutoMovieArchetypeBalanceBeam.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "balanceBeam",
    units: BALANCE_BEAM_UNITS,
    seed,
    fixed: params,
    bands: BALANCE_BEAM_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBalanceBeam(dimensions.value, params.id),
  );
}
