import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { PARALLEL_BARS_FIG_SOURCE } from "./PARALLEL_BARS_FIG_SOURCE";

/** The band of each free parallel bars dimension, by kind. */
export const PARALLEL_BARS_BANDS: Readonly<
  Record<
    AutoMovieArchetypeParallelBars.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeParallelBars.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  dipStation: {},
  parallelBars: {
    top: AutoMovieArchetypeBand.metres(1.99, 2.01, PARALLEL_BARS_FIG_SOURCE),
    length: AutoMovieArchetypeBand.metres(3.49, 3.51, PARALLEL_BARS_FIG_SOURCE),
    diameter: AutoMovieArchetypeBand.metres(
      0.039,
      0.041,
      PARALLEL_BARS_FIG_SOURCE,
    ),
    rise: AutoMovieArchetypeBand.metres(0.049, 0.051, PARALLEL_BARS_FIG_SOURCE),
    posts: AutoMovieArchetypeBand.metres(2.29, 2.31, PARALLEL_BARS_FIG_SOURCE),
  },
};
