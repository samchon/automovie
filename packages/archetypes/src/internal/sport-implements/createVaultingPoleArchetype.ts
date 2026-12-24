import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { VAULTING_POLE_BANDS } from "./VAULTING_POLE_BANDS";
import { VAULTING_POLE_SERIES } from "./VAULTING_POLE_SERIES";
import { VAULTING_POLE_UNITS } from "./VAULTING_POLE_UNITS";
import { declareVaultingPole } from "./declareVaultingPole";

/** Declare a vaulting pole. */
export function createVaultingPoleArchetype(
  params: AutoMovieArchetypeVaultingPole.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVaultingPole.Affordance,
  AutoMovieArchetypeVaultingPole.Dimension
> {
  return declareVaultingPole(takeStatedSizes<AutoMovieArchetypeVaultingPole.Dimension>({
    family: "vaultingPole",
    units: VAULTING_POLE_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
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
  }), params);
}
