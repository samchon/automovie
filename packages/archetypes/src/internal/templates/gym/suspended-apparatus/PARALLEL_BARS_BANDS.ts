import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeParallelBars } from "../../../../templates/gym/AutoMovieArchetypeParallelBars";

/** The norm's measures with the tolerance each has. */
const PARALLEL_BARS_FIG_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIG Apparatus Norms II MAG 5, 2.1.1–2.1.5",
  address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf#page=40",
  reads: "length 350 cm and height 200 cm within 1 cm, profile 5 by 4 cm within 1 mm, attachments 230 cm apart within 1 cm",
};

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
    top: AutoMovieArchetypeDraw.band("m", 1.99, 2.01, PARALLEL_BARS_FIG_SOURCE),
    length: AutoMovieArchetypeDraw.band("m", 3.49, 3.51, PARALLEL_BARS_FIG_SOURCE),
    diameter: AutoMovieArchetypeDraw.band("m", 
      0.039,
      0.041,
      PARALLEL_BARS_FIG_SOURCE,
    ),
    rise: AutoMovieArchetypeDraw.band("m", 0.049, 0.051, PARALLEL_BARS_FIG_SOURCE),
    posts: AutoMovieArchetypeDraw.band("m", 2.29, 2.31, PARALLEL_BARS_FIG_SOURCE),
    sag: AutoMovieArchetypeDraw.band("m", 0.05, 0.07, {
      type: "web",
      title: "FIG Apparatus Norms IV, MAG 5, 5.1 and 9.2.2",
      address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms%20IV%20.pdf#page=22",
      reads: "the middle of a rail goes down 50 to 70 mm under a static load of 1350 N",
    }),
  },
};
