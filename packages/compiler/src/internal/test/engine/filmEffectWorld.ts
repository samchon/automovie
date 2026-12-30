import type { IAutoMovieMaterializeCompiledEffects } from "@automovie/interface";

import { filmEffectRecipe } from "./filmEffectRecipe";
import { filmEffectZone } from "./filmEffectZone";

/**
 * Return the existing one-recipe, yard/gate-zone effect tables, preserving zone
 * order and seed contrast. The subordinate factories create fresh records for
 * each call; no production registry or renderer is installed.
 */
export function filmEffectWorld(): Pick<
  IAutoMovieMaterializeCompiledEffects.IInputs,
  "recipes" | "zones"
> {
  return {
    recipes: [filmEffectRecipe()],
    zones: [
      filmEffectZone("yard"),
      filmEffectZone("gate", "fog-recipe", 5),
    ],
  };
}
