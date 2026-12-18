import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { declareGolfTee } from "./declareGolfTee";

/** Draw and compile a planted golf tee. */
export function createGolfTeeArchetype(
  params: AutoMovieArchetypeGolfTee.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  "seat",
  AutoMovieArchetypeGolfTee.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeGolfTee.Dimension>({
      family: "golfTee",
      units: { height: "m", mass: "kg" },
      seed,
      fixed: params,
      bands: {
        height: AutoMovieArchetypeBand.metres(
          0.015,
          0.04,
          "Provisional exposed seat height for the planted practice tee",
          true,
        ),
      },
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareGolfTee(dimensions.value, params.id),
  );
}
