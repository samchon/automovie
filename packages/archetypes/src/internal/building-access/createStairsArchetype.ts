import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { STAIRS_BANDS } from "./STAIRS_BANDS";
import { STAIRS_BUILD } from "./STAIRS_BUILD";
import { STAIRS_IBC } from "./STAIRS_IBC";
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
  const { steps, riser, tread, railHeight, railDiameter, landing, mass, rail } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeStairs.Dimension> = {
    family: "stairs",
    units: STAIRS_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      steps,
      riser,
      tread,
      railHeight,
      railDiameter,
      landing,
      mass,
    },
    bands: STAIRS_BANDS,
    limits: {
      tread: {
        required: true,
        minimum: 0.279,
        maximum: null,
        unit: "m",
        source: `${STAIRS_IBC} 1011.5.2, treads at least 11 in (279 mm)`,
      },
      mass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "Positive authored mass per riser",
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
              source: "Positive authored landing depth",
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
      occupancy: { value: params.occupancy, options: STAIRS_OCCUPANCIES },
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
