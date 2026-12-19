import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStagePouch } from "../../models/weapons/AutoMovieArchetypeStagePouch";
import { HOLSTER_SLOTS } from "../costume-fittings/HOLSTER_SLOTS";
import { declareCartridgeBox } from "../costume-fittings/declareCartridgeBox";
import { HOLSTER_OPTIONS } from "../wearable-geometry/HOLSTER_OPTIONS";

/** Draw and compile a soldier's cartridge box. */
export function createStagePouchArchetype(
  params: AutoMovieArchetypeStagePouch.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStagePouch.Affordance,
  AutoMovieArchetypeStagePouch.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStagePouch.Dimension>({
      family: "holster",
      units: {
        length: "m",
        thickness: "m",
        depth: "m",
        width: "m",
        slots: "",
        mass: "kg",
      },
      seed,
      fixed: { ...params, slots: params.slots ?? HOLSTER_SLOTS.pouch!.slots },
      choices: { kind: { value: "pouch", options: HOLSTER_OPTIONS } },
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCartridgeBox(dimensions.value, params.id),
  );
}
