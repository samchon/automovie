import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageQuiver } from "../../models/weapons/AutoMovieArchetypeStageQuiver";
import { HOLSTER_SLOTS } from "../costume-fittings/HOLSTER_SLOTS";
import { declareQuiver } from "../costume-fittings/declareQuiver";
import { HOLSTER_OPTIONS } from "../wearable-geometry/HOLSTER_OPTIONS";

/** Draw and compile a quiver. */
export function createStageQuiverArchetype(
  params: AutoMovieArchetypeStageQuiver.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageQuiver.Affordance,
  AutoMovieArchetypeStageQuiver.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStageQuiver.Dimension>({
      family: "holster",
      units: { length: "m", diameter: "m", slots: "", mass: "kg" },
      seed,
      fixed: { ...params, slots: params.slots ?? HOLSTER_SLOTS.quiver!.slots },
      choices: { kind: { value: "quiver", options: HOLSTER_OPTIONS } },
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareQuiver(dimensions.value, params.id));
}
