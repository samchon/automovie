import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { FOOTBALL_FLAG_BANDS } from "./FOOTBALL_FLAG_BANDS";
import { FOOTBALL_FLAG_LENGTH } from "./FOOTBALL_FLAG_LENGTH";
import { FOOTBALL_FLAG_THICKNESS } from "./FOOTBALL_FLAG_THICKNESS";
import { FOOTBALL_FLAG_WIDTH } from "./FOOTBALL_FLAG_WIDTH";
import { declareFootballFlag } from "./declareFootballFlag";

/** Declare one flag of a flag football belt. */
export function createFootballFlagArchetype(
  params: AutoMovieArchetypeFootballFlag.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFootballFlag.Affordance,
  Dimension
> {
  const units = {
    length: "m",
    width: "m",
    thickness: "m",
    fold: "degrees",
    mass: "kg",
  } as const;
  return declareFootballFlag(
    takeStatedSizes<Dimension>({
      family: "footballFlag",
      units,
      seed,
      bands: FOOTBALL_FLAG_BANDS,
      fixed: {
        length: params.length ?? FOOTBALL_FLAG_LENGTH,
        width: params.width ?? FOOTBALL_FLAG_WIDTH,
        thickness: params.thickness ?? FOOTBALL_FLAG_THICKNESS,
        fold: params.fold ?? 80,
        mass: params.mass,
      },
      limits: {
        ...authoredLimits<Dimension>(units, { mass: "Weigh the flag." }),
        fold: {
          unit: "degrees",
          minimum: 0,
          maximum: 180,
          required: true,
          source: "A strip folds back on itself at most.",
        },
      },
    }),
    params,
  );
}

type Dimension = AutoMovieArchetypeFootballFlag.Dimension;
