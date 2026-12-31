import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeUnevenBars } from "../../../../templates/gym/AutoMovieArchetypeUnevenBars";

/**
 * Competition uneven bars dimensions.
 */
const UNEVEN_BARS_NORMS_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Gymnastics Apparatus Norms, WAG 2 §2",
  address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf",
};

/** The uneven bars' standard-height competition setup. */
export const UNEVEN_BARS_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeUnevenBars.Dimension, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeDraw.band("m", 2.39, 2.41, UNEVEN_BARS_NORMS_SOURCE),
  diameter: AutoMovieArchetypeDraw.band("m", 
    0.0392,
    0.0404,
    UNEVEN_BARS_NORMS_SOURCE,
  ),
  lowHeight: AutoMovieArchetypeDraw.band("m", 1.74, 1.76, UNEVEN_BARS_NORMS_SOURCE),
  highHeight: AutoMovieArchetypeDraw.band("m", 
    2.54,
    2.56,
    UNEVEN_BARS_NORMS_SOURCE,
  ),
  diagonal: AutoMovieArchetypeDraw.band("m", 1.3, 1.81, UNEVEN_BARS_NORMS_SOURCE),
  sag: AutoMovieArchetypeDraw.band("m", 0.07, 0.1, {
    type: "web",
    title: "FIG Apparatus Norms IV, WAG 2, 5.1 and 9.2.1",
    address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms%20IV%20.pdf#page=54",
    reads: "the middle of either bar goes down 70 to 100 mm under a static load of 1350 N",
  }),
};
