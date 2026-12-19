import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";
import { WEAPON_RACK_BANDS } from "./WEAPON_RACK_BANDS";
import { WEAPON_RACK_MODELS } from "./WEAPON_RACK_MODELS";
import { WEAPON_RACK_UNITS } from "./WEAPON_RACK_UNITS";
import { declareWeaponRack } from "./declareWeaponRack";

/** Draw and compile one of the two catalogued weapon racks. */
export function createWeaponRackArchetype(
  params: AutoMovieArchetypeWeaponRack.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWeaponRack.Affordance,
  AutoMovieArchetypeWeaponRack.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "weaponRack",
    units: WEAPON_RACK_UNITS,
    seed,
    fixed: params,
    bands: WEAPON_RACK_BANDS,
    choices: {
      model: {
        value: params.model,
        options: {
          medievalExtreme: { figures: WEAPON_RACK_MODELS.medievalExtreme },
          gladney: { figures: WEAPON_RACK_MODELS.gladney },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareWeaponRack(dimensions.value, params.id),
  );
}
