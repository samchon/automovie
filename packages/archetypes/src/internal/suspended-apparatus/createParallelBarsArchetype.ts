import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { PARALLEL_BARS_BANDS } from "./PARALLEL_BARS_BANDS";
import { PARALLEL_BARS_UNITS } from "./PARALLEL_BARS_UNITS";
import { declareParallelBars } from "./declareParallelBars";

/** Draw and compile gymnastics' parallel bars or a gym's dip station. */
export function createParallelBarsArchetype(
  params: AutoMovieArchetypeParallelBars.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeParallelBars.Affordance,
  AutoMovieArchetypeParallelBars.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeParallelBars.Dimension,
    { kind: AutoMovieArchetypeParallelBars.Kind }
  >({
    family: "parallelBars",
    units: PARALLEL_BARS_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          dipStation: { bands: PARALLEL_BARS_BANDS.dipStation },
          parallelBars: { bands: PARALLEL_BARS_BANDS.parallelBars },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareParallelBars(dimensions.value, params.id),
  );
}
