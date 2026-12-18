import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";
import { WEAPON_LOOP_BANDS } from "./WEAPON_LOOP_BANDS";
import { WEAPON_LOOP_MODELS } from "./WEAPON_LOOP_MODELS";
import { WEAPON_LOOP_UNITS } from "./WEAPON_LOOP_UNITS";
import { declareWeaponLoop } from "./declareWeaponLoop";

/** Draw and compile a belt loop for a baton or a back sleeve for a bat. */
export function createWeaponLoopArchetype(
  params: AutoMovieArchetypeWeaponLoop.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWeaponLoop.Affordance,
  AutoMovieArchetypeWeaponLoop.Dimension
> {
  const rings = WEAPON_LOOP_MODELS.belt!;
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "weaponLoop",
    units: WEAPON_LOOP_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          belt: {
            bands: WEAPON_LOOP_BANDS.belt,
            choices: {
              model: {
                value: params.model,
                options: {
                  safariland692s: { figures: rings.safariland692s },
                  rothco: { figures: rings.rothco },
                  highSpeedGear: { figures: rings.highSpeedGear },
                },
              },
            },
          },
          back: { bands: WEAPON_LOOP_BANDS.back },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareWeaponLoop(dimensions.value, params),
  );
}
