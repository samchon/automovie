import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { PULL_UP_BAR_FIG_SOURCE } from "../suspended-apparatus/PULL_UP_BAR_FIG_SOURCE";

/** The band of each pull-up bar dimension, by kind. */
export const PULL_UP_BAR_BANDS: Readonly<
  Record<
    AutoMovieArchetypePullUpBar.Kind,
    Readonly<Partial<Record<AutoMovieArchetypePullUpBar.Dimension, IAutoMovieModelBand>>>
  >
> = {
  gym: {},
  horizontalBar: {
    height: AutoMovieArchetypeBand.metres(2.8, 2.8, PULL_UP_BAR_FIG_SOURCE),
    length: AutoMovieArchetypeBand.metres(2.4, 2.4, PULL_UP_BAR_FIG_SOURCE),
    diameter: AutoMovieArchetypeBand.metres(
      0.028,
      0.028,
      PULL_UP_BAR_FIG_SOURCE,
    ),
  },
};
