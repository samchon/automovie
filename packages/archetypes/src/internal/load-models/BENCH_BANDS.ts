import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { BENCH_IPF } from "./BENCH_IPF";

/** The band of each free dimension, by kind. */
export const BENCH_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBench.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBench.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  flat: {
    width: AutoMovieArchetypeBand.metres(0.29, 0.32, BENCH_IPF),
    height: AutoMovieArchetypeBand.metres(0.42, 0.45, BENCH_IPF),
  },
  adjustable: {},
};
