import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { BENCH_BANDS } from "./BENCH_BANDS";
import { BENCH_UNITS } from "./BENCH_UNITS";
import { declareBench } from "./declareBench";

/** Draw and compile a flat weight bench. */
export function createBenchArchetype(
  params: AutoMovieArchetypeBench.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBench.Affordance,
  AutoMovieArchetypeBench.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeBench.Dimension,
    { kind: AutoMovieArchetypeBench.Kind }
  >({
    family: "bench",
    units: BENCH_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: { flat: { bands: BENCH_BANDS.flat } },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareBench(dimensions.value, params.id));
}
