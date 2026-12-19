import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { VAULTING_POLE_BANDS } from "./VAULTING_POLE_BANDS";
import { VAULTING_POLE_SERIES } from "./VAULTING_POLE_SERIES";
import { VAULTING_POLE_UNITS } from "./VAULTING_POLE_UNITS";
import { declareVaultingPole } from "./declareVaultingPole";

/** Draw and compile a vaulting pole. */
export function createVaultingPoleArchetype(
  params: AutoMovieArchetypeVaultingPole.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeVaultingPole.Affordance,
  AutoMovieArchetypeVaultingPole.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeVaultingPole.Dimension,
    { series: AutoMovieArchetypeVaultingPole.Series }
  >({
    family: "vaultingPole",
    units: VAULTING_POLE_UNITS,
    seed,
    fixed: params,
    bands: VAULTING_POLE_BANDS,
    choices: {
      series: {
        value: params.series,
        options: {
          "235": { figures: VAULTING_POLE_SERIES["235"] },
          "305": { figures: VAULTING_POLE_SERIES["305"] },
          "520": { figures: VAULTING_POLE_SERIES["520"] },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareVaultingPole(dimensions.value, params.id),
  );
}
