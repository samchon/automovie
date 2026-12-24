import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { HANDHOLD_BANDS } from "./HANDHOLD_BANDS";
import { HANDHOLD_BUILD } from "./HANDHOLD_BUILD";
import { HANDHOLD_STRAPS } from "./HANDHOLD_STRAPS";
import { HANDHOLD_UNITS } from "./HANDHOLD_UNITS";
import { declareHandhold } from "./declareHandhold";

/** Declare an upright grab pole or a hanging strap. */
export function createHandholdArchetype(
  params: AutoMovieArchetypeHandhold.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandhold.Affordance,
  AutoMovieArchetypeHandhold.Dimension
> {
  const { height, diameter, length, run, tape, mass } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeHandhold.Dimension> = {
    family: "handhold",
    units: HANDHOLD_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { height, diameter, length, run, tape, mass },
    choices: {
      kind: {
        value: params.kind,
        options: {
          pole: {
            choices: {
              sizes: specimenChoice<AutoMovieArchetypeHandhold.Dimension>(
                params.sizes,
                HANDHOLD_BANDS.pole,
                HANDHOLD_UNITS,
              ),
            },
            limits: {
              mass: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "kg",
                source: "Positive authored grab-pole mass",
              },
            },
          },
          strap: {
            limits: {
              run: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Positive authored overhead rail span",
              },
              tape: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Positive authored strap tape width and thickness",
              },
            },
            choices: {
              sizes: specimenChoice<AutoMovieArchetypeHandhold.Dimension>(
                params.sizes,
                HANDHOLD_BANDS.strap,
                HANDHOLD_UNITS,
                undefined,
                {
                  choices: {
                    strap: { value: params.strap, options: HANDHOLD_STRAPS },
                  },
                  fixes: ["length", "mass"],
                },
              ),
            },
          },
        },
      },
    },
  };
  return declareHandhold(params, draw, {
    ...HANDHOLD_BUILD,
    ...params.build,
  });
}
