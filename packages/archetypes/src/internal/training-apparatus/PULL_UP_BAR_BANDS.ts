import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { PULL_UP_BAR_FIG_SOURCE } from "../suspended-apparatus/PULL_UP_BAR_FIG_SOURCE";

/**
 * The band of each pull-up bar dimension, by kind.
 *
 * The horizontal bar's are the norm's measures with the tolerance each has.
 */
export const PULL_UP_BAR_BANDS: Readonly<
  Record<
    AutoMovieArchetypePullUpBar.Kind,
    Readonly<Partial<Record<AutoMovieArchetypePullUpBar.Dimension, IAutoMovieModelBand>>>
  >
> = {
  gym: {},
  horizontalBar: {
    top: AutoMovieArchetypeBand.metres(2.79, 2.81, PULL_UP_BAR_FIG_SOURCE),
    length: AutoMovieArchetypeBand.metres(2.39, 2.41, PULL_UP_BAR_FIG_SOURCE),
    diameter: AutoMovieArchetypeBand.metres(0.0279, 0.0281, PULL_UP_BAR_FIG_SOURCE),
    guySpan: AutoMovieArchetypeBand.metres(5.45, 5.55, PULL_UP_BAR_FIG_SOURCE),
    guyDepth: AutoMovieArchetypeBand.metres(3.95, 4.05, PULL_UP_BAR_FIG_SOURCE),
    // The norm gives the greatest thickness alone.
    guyDiameter: AutoMovieArchetypeBand.metres(0.01, 0.01, PULL_UP_BAR_FIG_SOURCE),
    sag: AutoMovieArchetypeBand.metres(
      0.08,
      0.1,
      "FIG Apparatus Norms IV, MAG 6, 5.1 and 9.2.1: the middle of the bar goes down 80 to 100 mm under a static pull of 2200 N (https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms%20IV%20.pdf#page=27)",
    ),
  },
};
