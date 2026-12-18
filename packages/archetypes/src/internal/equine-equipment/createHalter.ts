import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeHalter } from "../../models/animals/equine/AutoMovieArchetypeHalter";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareHalter } from "./declareHalter";
import { fitEquineTack } from "./fitEquineTack";

/** Compile a halter fitted to one equid's head. */
export function createHalter(
  { length, radius }: AutoMovieArchetypeHalter.IHead,
  params: AutoMovieArchetypeHalter.IParams = {},
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHalter.Affordance,
  AutoMovieArchetypeHalter.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeHalter.Dimension>({
      family: "halter",
      units: { length: "m", radius: "m" },
      fixed: { length, radius },
      bands: { length: fitEquineTack(length), radius: fitEquineTack(radius) },
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareHalter(dimensions.value, params.id));
}
