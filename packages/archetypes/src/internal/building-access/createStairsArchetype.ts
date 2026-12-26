import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { STAIRS_BANDS } from "./STAIRS_BANDS";
import { STAIRS_BUILD } from "./STAIRS_BUILD";
import { STAIRS_LANDING } from "./STAIRS_LANDING";
import { STAIRS_OCCUPANCIES } from "./STAIRS_OCCUPANCIES";
import { STAIRS_UNITS } from "./STAIRS_UNITS";
import { declareStairs } from "./declareStairs";

/** Declare a straight flight with a level landing at its top. */
export function createStairsArchetype(
  params: AutoMovieArchetypeStairs.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStairs.Affordance,
  AutoMovieArchetypeStairs.Dimension
> {
  const { steps, riser, tread, width, railHeight, railDiameter, landing, mass, rail } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeStairs.Dimension> = {
    family: "stairs",
    units: STAIRS_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      steps,
      riser,
      tread,
      width,
      ...(rail === "none" ? {} : { railHeight, railDiameter }),
      landing,
      mass,
    },
    bands:
      rail === "none" ? { riser: STAIRS_BANDS.riser } : STAIRS_BANDS,
    limits: {
      steps: countLimit(2, "A flight has a step below its landing."),
      tread: authoredLimit("m", "A tread has a depth."),
      ...(width === undefined
        ? {}
        : { width: authoredLimit("m", "A person walks up the flight.") }),
      mass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "A positive mass per riser",
      },
      ...(landing === undefined
        ? {}
        : {
            landing: {
              required: true,
              minimum: 0,
              maximum: null,
              open: "minimum",
              unit: "m",
              source: "A positive landing depth",
            },
          }),
    },
    laws: {
      slant: { type: "distance", offsets: ["riser", "tread"] },
      // The least the code takes, where the author states no depth.
      ...(landing === undefined
        ? {
            landing: {
              operator: "min",
              left: { dimension: "width" },
              right: STAIRS_LANDING,
            },
          }
        : {}),
    },
    choices: {
      // A class only decides a width that the author leaves open.
      ...(width === undefined || params.occupancy !== undefined
        ? { occupancy: { value: params.occupancy, options: STAIRS_OCCUPANCIES } }
        : {}),
      rail: {
        value: rail,
        options: { left: {}, right: {}, both: {}, none: {} },
      },
    },
  };
  return declareStairs({ ...params, rail }, draw, {
    ...STAIRS_BUILD,
    ...params.build,
  });
}
