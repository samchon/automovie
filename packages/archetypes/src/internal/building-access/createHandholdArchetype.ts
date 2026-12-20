import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { HANDHOLD_BANDS } from "./HANDHOLD_BANDS";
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
  const { height, diameter, run, tape, mass } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeHandhold.Dimension> = {
    family: "handhold",
    units: HANDHOLD_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { height, diameter, run, tape, mass },
    choices: {
      kind: {
        value: params.kind,
        options: {
          pole: {
            bands: HANDHOLD_BANDS.pole,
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
            bands: HANDHOLD_BANDS.strap,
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
              strap: { value: params.strap, options: HANDHOLD_STRAPS },
            },
          },
        },
      },
    },
  };
  return declareHandhold(params, draw);
}
