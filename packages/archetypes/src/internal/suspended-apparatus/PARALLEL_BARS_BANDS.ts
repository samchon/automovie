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
    top: AutoMovieArchetypeBand.metres(2, 2, PARALLEL_BARS_FIG_SOURCE),
    length: AutoMovieArchetypeBand.metres(3.5, 3.5, PARALLEL_BARS_FIG_SOURCE),
    diameter: AutoMovieArchetypeBand.metres(0.04, 0.04, PARALLEL_BARS_FIG_SOURCE),
    rise: AutoMovieArchetypeBand.metres(0.05, 0.05, PARALLEL_BARS_FIG_SOURCE),
    posts: AutoMovieArchetypeBand.metres(2.3, 2.3, PARALLEL_BARS_FIG_SOURCE),
  },
};
