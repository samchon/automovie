import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeIcePatch } from "../../models/sport/field/AutoMovieArchetypeIcePatch";
import { declareIcePatch } from "./declareIcePatch";

/** Compile a level ice patch of the stock staging footprint or an authored one. */
export function createIcePatchArchetype(
  params: AutoMovieArchetypeIcePatch.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  "surface",
  AutoMovieArchetypeIcePatch.Dimension
> {
  const { width = 2.4, length = 4, thickness = 0.025 } = params;
  const source: string = "Stock ice staging footprint or authored footprint";
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeIcePatch.Dimension>({
      family: "icePatch",
      units: { width: "m", length: "m", thickness: "m", mass: "kg" },
      seed,
      bands: {
        width: AutoMovieArchetypeBand.metres(width, width, source),
        length: AutoMovieArchetypeBand.metres(length, length, source),
        thickness: AutoMovieArchetypeBand.metres(thickness, thickness, source),
      },
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareIcePatch(dimensions.value, params.id),
  );
}
