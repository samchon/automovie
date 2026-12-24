import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { RAMP_BANDS } from "./RAMP_BANDS";
import { RAMP_BUILD } from "./RAMP_BUILD";
import { RAMP_UNITS } from "./RAMP_UNITS";
import { STAIRS_BANDS } from "./STAIRS_BANDS";
import { declareRamp } from "./declareRamp";

/** Declare a straight ramp that rises along `+Z` from the floor. */
export function createRampArchetype(
  params: AutoMovieArchetypeRamp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRamp.Affordance,
  AutoMovieArchetypeRamp.Dimension
> {
  const { slope, rise, width, railHeight, railDiameter, mass } = params;
  const rail: AutoMovieArchetypeRamp.Rail = params.rail ?? "both";
  // The standard's clause on rails is one for stairs and ramps.
  const railed = {
    bands: {
      railHeight: STAIRS_BANDS.railHeight,
      railDiameter: STAIRS_BANDS.railDiameter,
    },
  };
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeRamp.Dimension> = {
    family: "ramp",
    units: RAMP_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { slope, rise, width, railHeight, railDiameter, mass },
    bands: RAMP_BANDS,
    limits: {
      width: authoredLimit("m", "The ramp is clear between its rails."),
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
    choices: {
      rail: {
        value: rail,
        options: { left: railed, right: railed, both: railed, none: {} },
      },
    },
  };
  return declareRamp({ ...params, rail }, takeStatedSizes(draw), {
    ...RAMP_BUILD,
    ...params.build,
  });
}
