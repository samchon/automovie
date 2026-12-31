import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypePullUpBar } from "../../../../templates/gym/AutoMovieArchetypePullUpBar";

/**
 * The norm that sizes a gymnastics horizontal bar.
 */
const PULL_UP_BAR_FIG_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIG Apparatus Norms, MAG 6 §1.3, §2.1 and §2.2",
  address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf#page=42",
  reads: "upper edge 280 cm, length between attachment points 240 cm and anchors 550 by 400 cm apart, cables of at most 1 cm",
};

/**
 * The band of each pull-up bar dimension, by kind.
 *
 * The horizontal bar's are the norm's measures with the tolerance each has.
 */
export const PULL_UP_BAR_BANDS: Readonly<
  Record<
    AutoMovieArchetypePullUpBar.Kind,
    Readonly<Partial<Record<AutoMovieArchetypePullUpBar.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>
  >
> = {
  gym: {},
  horizontalBar: {
    top: AutoMovieArchetypeDraw.band("m", 2.79, 2.81, PULL_UP_BAR_FIG_SOURCE),
    length: AutoMovieArchetypeDraw.band("m", 2.39, 2.41, PULL_UP_BAR_FIG_SOURCE),
    diameter: AutoMovieArchetypeDraw.band("m", 0.0279, 0.0281, PULL_UP_BAR_FIG_SOURCE),
    guySpan: AutoMovieArchetypeDraw.band("m", 5.45, 5.55, PULL_UP_BAR_FIG_SOURCE),
    guyDepth: AutoMovieArchetypeDraw.band("m", 3.95, 4.05, PULL_UP_BAR_FIG_SOURCE),
    // The norm gives the greatest thickness alone.
    guyDiameter: AutoMovieArchetypeDraw.value("m", 0.01, PULL_UP_BAR_FIG_SOURCE),
    sag: AutoMovieArchetypeDraw.band("m", 
      0.08,
      0.1,
      {
        type: "web",
        title: "FIG Apparatus Norms IV, MAG 6, 5.1 and 9.2.1",
        address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms%20IV%20.pdf#page=27",
        reads: "the middle of the bar goes down 80 to 100 mm under a static pull of 2200 N",
      },
    ),
  },
};
