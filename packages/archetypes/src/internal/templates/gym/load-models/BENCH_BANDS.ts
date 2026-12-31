import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeBench } from "../../../../templates/gym/AutoMovieArchetypeBench";
import { BENCH_IPF } from "./BENCH_IPF";

/** The band of each free dimension of a flat bench and of an adjustable one. */
export const BENCH_BANDS: Readonly<
  Record<
    "flat" | "adjustable",
    Readonly<
      Partial<Record<AutoMovieArchetypeBench.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  flat: {
    width: AutoMovieArchetypeDraw.band("m", 0.29, 0.32, BENCH_IPF),
    height: AutoMovieArchetypeDraw.band("m", 0.42, 0.45, BENCH_IPF),
  },
  adjustable: {},
};
