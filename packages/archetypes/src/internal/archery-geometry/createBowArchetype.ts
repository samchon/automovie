import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import type { AutoMovieArchetypeStageHandBowProp } from "../../models/weapons/AutoMovieArchetypeStageHandBowProp";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { figureOptions } from "../authored-measures/figureOptions";
import { limitWithin } from "../authored-measures/limitWithin";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BOW_BRACES } from "../stage-prop-geometry/BOW_BRACES";
import { BOW_CROSSBOW } from "../stage-prop-geometry/BOW_CROSSBOW";
import { BOW_MODELS } from "../stage-prop-geometry/BOW_MODELS";
import { BOW_UNITS } from "../stage-prop-geometry/BOW_UNITS";
import { BOW_WEIGHTS } from "../stage-prop-geometry/BOW_WEIGHTS";
import { BOW_BANDS } from "./BOW_BANDS";
import { BOW_COLORS } from "./BOW_COLORS";
import { HAND_BOW_BUILD } from "./HAND_BOW_BUILD";
import { declareCrossbow } from "./declareCrossbow";
import { declareHandBow } from "./declareHandBow";

/**
 * Declare a hand bow or a crossbow. A longbow is one of three read
 * approximations whole, a recurve one of its maker's two lengths with that
 * length's brace range, and a horse bow one of two read bows at one of its
 * maker's draw weights. The author's own sizes stand for any other bow.
 */
export function createBowArchetype(
  params:
    | AutoMovieArchetypeBow.IParams
    | AutoMovieArchetypeStageHandBowProp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBow.Affordance,
  AutoMovieArchetypeBow.Dimension
> {
  const measure = authoredLimit<AutoMovieArchetypeBow.Dimension>(
    "m",
    "Supply the measured stage prop dimension in metres.",
  );
  const riser = limitWithin<AutoMovieArchetypeBow.Dimension>(
    "m",
    "length",
    "The rigid riser is a part of the bow's length.",
  );
  const build: AutoMovieArchetypeBow.IHandBow | null =
    params.kind === "crossbow"
      ? null
      : { ...HAND_BOW_BUILD[params.kind], ...params.build };
  const rigid = (build?.riser ?? null) === null ? {} : { riserLength: riser };
  const braced: boolean = params.brace !== undefined || (build?.brace ?? null) === null;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeBow.Dimension> = {
    family: "bow",
    units: BOW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          longbow: {
            limits: {
              nockHeight: measure,
              ...rigid,
              ...(braced ? { brace: measure } : {}),
            },
            choices: {
              sizes: specimenChoice<AutoMovieArchetypeBow.Dimension>(
                params.sizes,
                BOW_BANDS.longbow,
                BOW_UNITS,
                undefined,
                {
                  choices: {
                    model: {
                      value: params.model,
                      options: figureOptions<AutoMovieArchetypeBow.Dimension>(
                        BOW_MODELS.longbow,
                      ),
                    },
                  },
                  fixes: ["mass", "draw"],
                },
              ),
            },
          },
          recurve: {
            limits: {
              depth: measure,
              mass: authoredLimit(
                "kg",
                "Weigh the complete bow, including both limbs.",
              ),
              draw: authoredLimit(
                "N",
                "Force stated for the selected limbs at the rated length.",
              ),
            },
            choices: {
              sizes: specimenChoice<AutoMovieArchetypeBow.Dimension>(
                params.sizes,
                BOW_BANDS.recurve,
                BOW_UNITS,
                { riserLength: riser },
                {
                  choices: {
                    model: {
                      value: params.model,
                      options: figureOptions<AutoMovieArchetypeBow.Dimension>(
                        BOW_MODELS.recurve,
                        {
                          hoyt68: { bands: BOW_BRACES.hoyt68! },
                          hoyt70: { bands: BOW_BRACES.hoyt70! },
                        },
                      ),
                    },
                  },
                  fixes: ["length", "riserLength", "brace"],
                },
              ),
            },
          },
          horseBow: {
            limits: { depth: measure, nockHeight: measure, ...rigid },
            choices: {
              sizes: specimenChoice<AutoMovieArchetypeBow.Dimension>(
                params.sizes,
                BOW_BANDS.horseBow,
                BOW_UNITS,
                undefined,
                {
                  choices: {
                    model: {
                      value: params.model,
                      options: figureOptions<AutoMovieArchetypeBow.Dimension>(
                        BOW_MODELS.horseBow,
                      ),
                    },
                    weight: {
                      value: params.weight,
                      options: figureOptions<AutoMovieArchetypeBow.Dimension>(
                        BOW_WEIGHTS.horseBow!,
                      ),
                    },
                  },
                  fixes: ["length", "mass", "draw"],
                },
              ),
            },
          },
          crossbow: {
            limits: { triggerTravel: measure },
            choices: {
              sizes: specimenChoice(params.sizes, BOW_BANDS.crossbow, BOW_UNITS),
            },
          },
        },
      },
    },
  };
  const colors = { ...BOW_COLORS, ...params.colors };
  return params.kind === "crossbow"
    ? declareCrossbow(
        draw,
        params.location,
        params.id,
        params.spanning,
        { ...BOW_CROSSBOW, ...params.build },
        colors,
      )
    : declareHandBow(draw, params.location, params.id, build!, braced, colors);
}
