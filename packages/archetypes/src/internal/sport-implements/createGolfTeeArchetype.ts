import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { declareGolfTee } from "./declareGolfTee";

/** Declare a planted golf tee. */
export function createGolfTeeArchetype(
  params: AutoMovieArchetypeGolfTee.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  "seat",
  AutoMovieArchetypeGolfTee.Dimension
> {
  return declareGolfTee({
      family: "golfTee",
      units: { height: "m", mass: "kg" },
      seed,
      fixed: params,
      limits: {
        height: { unit: "m", required: true, minimum: 0.003, open: "minimum", maximum: null, source: "The tee neck must stand above the ground." },
      },
    }, params);
}
