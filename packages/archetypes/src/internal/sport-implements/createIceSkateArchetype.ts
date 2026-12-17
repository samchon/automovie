import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeIceSkate } from "../../sport/equipment/AutoMovieArchetypeIceSkate";
import { declareIceSkate } from "./declareIceSkate";

/** Draw and compile a hockey skate. */
export function createIceSkateArchetype(
  params: AutoMovieArchetypeIceSkate.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeIceSkate.Affordance,
  "mass"
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<"mass">({
    family: "iceSkate",
    units: { mass: "kg" },
    seed,
    fixed: params,
    bands: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.7,
        1.1,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareIceSkate(dimensions.value, params.id),
  );
}
