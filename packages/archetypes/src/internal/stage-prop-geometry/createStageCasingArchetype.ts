import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageCasing } from "../../models/weapons/AutoMovieArchetypeStageCasing";
import { STAGE_CASING } from "./STAGE_CASING";
import { declareStageCasing } from "./declareStageCasing";

/** Compile the one catalogued rifle casing. */
export function createStageCasingArchetype(
  params: AutoMovieArchetypeStageCasing.IParams = {},
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageCasing.Affordance,
  AutoMovieArchetypeStageCasing.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeStageCasing.Dimension
  >({
    family: "stageCasing",
    units: { length: "m", diameter: "m", mass: "kg" },
    choices: {
      model: {
        options: {
          springfield: {
            figures: {
              length: STAGE_CASING.length,
              diameter: STAGE_CASING.rim,
              mass: STAGE_CASING.mass,
            },
          },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageCasing(dimensions.value, params.id),
  );
}
