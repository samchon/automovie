import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import type { AutoMovieArchetypeStageHandBowProp } from "../../models/weapons/AutoMovieArchetypeStageHandBowProp";
import { BOW_BRACES } from "../stage-prop-geometry/BOW_BRACES";
import { BOW_MODELS } from "../stage-prop-geometry/BOW_MODELS";
import { BOW_UNITS } from "../stage-prop-geometry/BOW_UNITS";
import { BOW_WEIGHTS } from "../stage-prop-geometry/BOW_WEIGHTS";
import { BOW_BANDS } from "./BOW_BANDS";
import { declareCrossbow } from "./declareCrossbow";
import { declareHandBow } from "./declareHandBow";

/**
 * Draw and compile a hand bow or a crossbow. A longbow is one of three read
 * approximations whole, a recurve one of its maker's two lengths with that
 * length's brace range, and a horse bow one of two read bows at one of its
 * maker's draw weights.
 */
export function createBowArchetype(
  params:
    | AutoMovieArchetypeBow.IParams
    | AutoMovieArchetypeStageHandBowProp.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBow.Affordance,
  AutoMovieArchetypeBow.Dimension
> {
  const { longbow, recurve, horseBow } = BOW_MODELS;
  const weights = BOW_WEIGHTS.horseBow!;
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "bow",
    units: BOW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          longbow: {
            bands: BOW_BANDS.longbow,
            choices: {
              model: {
                value: params.model,
                options: {
                  s1: { figures: longbow.s1 },
                  s2: { figures: longbow.s2 },
                  s3: { figures: longbow.s3 },
                },
              },
            },
          },
          recurve: {
            bands: BOW_BANDS.recurve,
            choices: {
              model: {
                value: params.model,
                options: {
                  hoyt68: {
                    figures: recurve.hoyt68,
                    bands: BOW_BRACES.hoyt68!,
                  },
                  hoyt70: {
                    figures: recurve.hoyt70,
                    bands: BOW_BRACES.hoyt70!,
                  },
                },
              },
            },
          },
          horseBow: {
            bands: BOW_BANDS.horseBow,
            choices: {
              model: {
                value: params.model,
                options: {
                  warrior: { figures: horseBow.warrior },
                  zenith: { figures: horseBow.zenith },
                },
              },
              weight: {
                value: params.weight,
                options: {
                  lb15: { figures: weights.lb15 },
                  lb20: { figures: weights.lb20 },
                  lb25: { figures: weights.lb25 },
                  lb30: { figures: weights.lb30 },
                  lb35: { figures: weights.lb35 },
                  lb40: { figures: weights.lb40 },
                  lb45: { figures: weights.lb45 },
                  lb50: { figures: weights.lb50 },
                  lb55: { figures: weights.lb55 },
                  lb60: { figures: weights.lb60 },
                },
              },
            },
          },
          crossbow: { bands: BOW_BANDS.crossbow },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    params.kind === "crossbow"
      ? declareCrossbow(dimensions.value, params.id)
      : declareHandBow(params.kind, dimensions.value, params.id),
  );
}
