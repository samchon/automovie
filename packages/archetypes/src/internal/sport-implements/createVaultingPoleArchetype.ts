import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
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
  const own: boolean = params.series === undefined &&
    params.length !== undefined;
  return declareVaultingPole(
    takeStatedSizes<AutoMovieArchetypeVaultingPole.Dimension>({
      family: "vaultingPole",
      units: VAULTING_POLE_UNITS,
      seed,
      limits: {
        mass: {
          unit: "kg",
          minimum: 0,
          open: "minimum",
          maximum: null,
          required: true,
          source: "Weigh the complete assembly in kilograms.",
        },
        ...(own ? { length: authoredLimit("m", "The pole has a length.") } : {}),
      },
      fixed: params,
      bands: VAULTING_POLE_BANDS,
      choices: own
        ? undefined
        : {
            series: {
              value: params.series,
              options: {
                "235": { figures: VAULTING_POLE_SERIES["235"] },
                "305": { figures: VAULTING_POLE_SERIES["305"] },
                "520": { figures: VAULTING_POLE_SERIES["520"] },
              },
            },
          },
    }),
    params,
  );
}
