import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";
import { BALANCE_POLE_BANDS } from "./BALANCE_POLE_BANDS";
import { BALANCE_POLE_UNITS } from "./BALANCE_POLE_UNITS";
import { declareBalancePole } from "./declareBalancePole";

/** Draw and compile a wire walker's balancing pole. */
export function createBalancePole(
  params: AutoMovieArchetypeBalancePole.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBalancePole.Affordance,
  AutoMovieArchetypeBalancePole.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "balancePole",
    units: BALANCE_POLE_UNITS,
    seed,
    fixed: params,
    bands: BALANCE_POLE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBalancePole(dimensions.value, params.id),
  );
}
