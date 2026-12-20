import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { STAIRS_BANDS } from "./STAIRS_BANDS";
import { STAIRS_IBC } from "./STAIRS_IBC";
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
  const { riser, tread, railHeight, railDiameter, mass } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeStairs.Dimension> = {
    family: "stairs",
    units: STAIRS_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      steps: params.steps ?? 12,
      riser,
      tread,
      railHeight,
      railDiameter,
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
    },
    laws: {
      slant: { type: "distance", offsets: ["riser", "tread"] },
    },
    choices: {
      occupancy: { value: params.occupancy, options: STAIRS_OCCUPANCIES },
      rail: {
        value: params.rail ?? "both",
        options: { left: {}, right: {}, both: {}, none: {} },
      },
    },
  };
  return declareStairs(params, draw);
}
