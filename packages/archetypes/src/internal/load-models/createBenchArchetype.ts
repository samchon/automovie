import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { BENCH_BANDS } from "./BENCH_BANDS";
import { BENCH_UNITS } from "./BENCH_UNITS";
import { declareBench } from "./declareBench";

/** Declare a flat weight bench. */
export function createBenchArchetype(
  params: AutoMovieArchetypeBench.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBench.Affordance,
  AutoMovieArchetypeBench.Dimension
> {
  const { length, width, height, mass } = params;
  return declareBench({
    family: "bench",
    units: BENCH_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { length, width, height, mass },
    choices: {
      kind: {
        value: params.kind ?? "flat",
        options: { flat: { bands: BENCH_BANDS.flat } },
      },
    },
  }, params);
}
