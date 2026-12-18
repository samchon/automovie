import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { SWORD_BANDS } from "../blade-geometry/SWORD_BANDS";
import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";
import { SWORD_UNITS } from "./SWORD_UNITS";
import { declareSword } from "./declareSword";

/**
 * Draw and compile a sword, sabre, dagger or knife. A longsword and an arming
 * sword are one of their maker's swords whole, and a sabre's pattern fixes its
 * weight.
 */
export function createSwordArchetype(
  params: AutoMovieArchetypeSword.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSword.Affordance,
  AutoMovieArchetypeSword.Dimension
> {
  const { longsword, armingSword, sabre } = SWORD_MODELS;
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "sword",
    units: SWORD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          longsword: {
            choices: {
              model: {
                value: params.model,
                options: {
                  crecy: { figures: longsword!.crecy },
                  regent: { figures: longsword!.regent },
                },
              },
            },
          },
          armingSword: {
            choices: {
              model: {
                value: params.model,
                options: {
                  knight: { figures: armingSword!.knight },
                  poitiers: { figures: armingSword!.poitiers },
                },
              },
            },
          },
          sabre: {
            bands: SWORD_BANDS.sabre,
            choices: {
              model: {
                value: params.model,
                options: {
                  officer: { figures: sabre!.officer },
                  trooper: { figures: sabre!.trooper },
                },
              },
            },
          },
          katana: { bands: SWORD_BANDS.katana },
          rapier: { bands: SWORD_BANDS.rapier },
          dagger: { bands: SWORD_BANDS.dagger },
          knife: { bands: SWORD_BANDS.knife },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareSword(dimensions.value, params));
}
