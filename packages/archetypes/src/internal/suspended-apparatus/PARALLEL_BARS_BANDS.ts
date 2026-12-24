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
    sag: AutoMovieArchetypeBand.metres(
      0.05,
      0.07,
      "FIG Apparatus Norms IV, MAG 5, 5.1 and 9.2.2: the middle of a rail goes down 50 to 70 mm under a static load of 1350 N (https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms%20IV%20.pdf#page=22)",
    ),
  },
};
