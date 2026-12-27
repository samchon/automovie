import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { modelChoice } from "../authored-measures/modelChoice";
import { VAULTING_POLE_BANDS } from "./VAULTING_POLE_BANDS";
import { VAULTING_POLE_SERIES } from "./VAULTING_POLE_SERIES";
import { VAULTING_POLE_UNITS } from "./VAULTING_POLE_UNITS";
import { declareVaultingPole } from "./declareVaultingPole";

/** Declare a vaulting pole: one of a read series, or of its author's length. */
export function createVaultingPoleArchetype(
  params: AutoMovieArchetypeVaultingPole.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVaultingPole.Affordance,
  AutoMovieArchetypeVaultingPole.Dimension
> {
  return declareVaultingPole(
    {
      family: "vaultingPole",
      units: VAULTING_POLE_UNITS,
      seed,
      limits: authoredLimits<AutoMovieArchetypeVaultingPole.Dimension>(
        VAULTING_POLE_UNITS,
        {
          mass: "Weigh the pole.",
        },
      ),
      fixed: params,
      bands: VAULTING_POLE_BANDS,
      choices: {
        series: modelChoice<AutoMovieArchetypeVaultingPole.Dimension>(
          params.series,
          VAULTING_POLE_SERIES,
          VAULTING_POLE_UNITS,
          { length: "The pole has a length." },
        ),
      },
    },
    params,
  );
}
