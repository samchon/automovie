import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { SWITCH_BANDS } from "./SWITCH_BANDS";
import { SWITCH_UNITS } from "./SWITCH_UNITS";
import { declareSwitch } from "./declareSwitch";

type Dimension = AutoMovieArchetypeSwitch.Dimension;

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

const BUTTON_MINIMUM: IAutoMovieModelLimit<Dimension> = {
  minimum: 0.019,
  maximum: null,
  required: true,
  unit: "m",
  source:
    "2010 ADA Standards 407.2.1.2, call buttons at least 3/4 in (19 mm) across (https://www.access-board.gov/ada/chapter/ch04/)",
};

/** Declare a rocker light switch or a round call button. */
export function createSwitchArchetype(
  params: AutoMovieArchetypeSwitch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSwitch.Affordance, Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.height !== undefined) fixed.height = params.height;
  if (params.size !== undefined) fixed.size = params.size;
  if (params.width !== undefined) fixed.width = params.width;
  if (params.travel !== undefined) fixed.travel = params.travel;
  if (params.mass !== undefined) fixed.mass = params.mass;

  return declareSwitch(params.kind, params.location, params.id, {
    family: "switch",
    units: SWITCH_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          rocker: {
            bands: SWITCH_BANDS.rocker,
            limits: {
              size: positiveLimit("m", "Author-supplied rocker face height"),
              width: positiveLimit("m", "Author-supplied rocker face width"),
              travel: positiveLimit("m", "Author-supplied rocker press travel"),
              mass: positiveLimit("kg", "Author-supplied rocker switch mass"),
            },
          },
          button: {
            bands: SWITCH_BANDS.button,
            limits: {
              size: BUTTON_MINIMUM,
              width: BUTTON_MINIMUM,
              travel: positiveLimit("m", "Author-supplied call button travel"),
              mass: positiveLimit("kg", "Author-supplied call button mass"),
            },
          },
        },
      },
    },
  });
}
