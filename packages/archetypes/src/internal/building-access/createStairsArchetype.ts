import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { IStairsChoices } from "./IStairsChoices";
import { STAIRS_BANDS } from "./STAIRS_BANDS";
import { STAIRS_OCCUPANCIES } from "./STAIRS_OCCUPANCIES";
import { STAIRS_UNITS } from "./STAIRS_UNITS";
import { declareStairs } from "./declareStairs";

/** Draw and compile a straight flight with a level landing at its top. */
export function createStairsArchetype(
  params: AutoMovieArchetypeStairs.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStairs.Affordance,
  AutoMovieArchetypeStairs.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeStairs.Dimension,
    IStairsChoices
  >({
    family: "stairs",
    units: STAIRS_UNITS,
    seed,
    fixed: { ...params, steps: params.steps ?? 12 },
    bands: STAIRS_BANDS,
    choices: {
      occupancy: { value: params.occupancy, options: STAIRS_OCCUPANCIES },
      rail: {
        value: params.rail ?? "both",
        options: { left: {}, right: {}, both: {}, none: {} },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareStairs(dimensions.value, params.id));
}
