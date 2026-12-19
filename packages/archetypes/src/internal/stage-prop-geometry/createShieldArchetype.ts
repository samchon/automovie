import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { SHIELD_BANDS } from "./SHIELD_BANDS";
import { SHIELD_MODELS } from "./SHIELD_MODELS";
import { SHIELD_UNITS } from "./SHIELD_UNITS";
import { declareShield } from "./declareShield";

/** Draw and compile a catalogued buckler, a round shield or a strapped one. */
export function createShieldArchetype(
  params: AutoMovieArchetypeShield.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeShield.Affordance,
  AutoMovieArchetypeShield.Dimension
> {
  const bucklers = SHIELD_MODELS.buckler!;
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "shield",
    units: SHIELD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          buckler: {
            choices: {
              model: {
                value: params.model,
                options: {
                  a315: { figures: bucklers.a315 },
                  a316: { figures: bucklers.a316 },
                },
              },
            },
          },
          round: { bands: SHIELD_BANDS.round },
          strapped: { bands: SHIELD_BANDS.strapped },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareShield(dimensions.value, params));
}
