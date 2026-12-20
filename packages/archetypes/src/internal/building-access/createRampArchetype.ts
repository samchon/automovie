import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { RAMP_ADA } from "./RAMP_ADA";
import { RAMP_BANDS } from "./RAMP_BANDS";
import { RAMP_UNITS } from "./RAMP_UNITS";
import { declareRamp } from "./declareRamp";

/** Declare a straight ramp that rises along `+Z` from the floor. */
export function createRampArchetype(
  params: AutoMovieArchetypeRamp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRamp.Affordance,
  AutoMovieArchetypeRamp.Dimension
> {
  const { slope, rise, width, mass } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeRamp.Dimension> = {
    family: "ramp",
    units: RAMP_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { slope, rise, width, mass },
    bands: RAMP_BANDS,
    limits: {
      width: {
        required: true,
        minimum: 0.915,
        maximum: null,
        unit: "m",
        source: `${RAMP_ADA} 405.5, clear width at least 36 in (915 mm)`,
      },
      mass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "Positive authored ramp mass",
      },
    },
    laws: {
      run: {
        operator: "/",
        left: { dimension: "rise" },
        right: { dimension: "slope" },
      },
      length: { type: "distance", offsets: ["run", "rise"] },
    },
  };
  return declareRamp(params, draw);
}
