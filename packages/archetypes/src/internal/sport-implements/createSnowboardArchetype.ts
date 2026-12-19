import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { declareSnowboard } from "./declareSnowboard";

/** Draw and compile a snowboard. */
export function createSnowboardArchetype(
  params: AutoMovieArchetypeSnowboard.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSnowboard.Affordance,
  "mass"
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<"mass">({
    family: "snowboard",
    units: { mass: "kg" },
    seed,
    fixed: params,
    bands: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        2.8,
        3.8,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSnowboard(dimensions.value, params.id),
  );
}
