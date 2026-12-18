import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageHolster } from "../../models/weapons/AutoMovieArchetypeStageHolster";
import { HOLSTER_MODELS } from "../costume-fittings/HOLSTER_MODELS";
import { declareHolster } from "../costume-fittings/declareHolster";
import { HOLSTER_OPTIONS } from "../wearable-geometry/HOLSTER_OPTIONS";

/** Draw and compile a belt holster at one of the maker's ride heights. */
export function createStageHolsterArchetype(
  params: AutoMovieArchetypeStageHolster.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageHolster.Affordance,
  AutoMovieArchetypeStageHolster.Dimension
> {
  const { midRide, lowRide, highRide } = HOLSTER_MODELS.holster!;
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStageHolster.Dimension>({
      family: "holster",
      units: { ride: "m", depth: "m", mass: "kg" },
      seed,
      fixed: params,
      choices: {
        kind: { value: "holster", options: HOLSTER_OPTIONS },
        model: {
          value: params.model,
          options: {
            midRide: { figures: midRide },
            lowRide: { figures: lowRide },
            highRide: { figures: highRide },
          },
        },
      },
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareHolster(dimensions.value, params.id),
  );
}
