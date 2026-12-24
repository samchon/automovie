import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { KERB_BODY } from "./KERB_BODY";
import { KERB_HB2 } from "./KERB_HB2";
import { KERB_IRC } from "./KERB_IRC";
import { KERB_UPSTAND } from "./KERB_UPSTAND";

/** The published range of each dimension the author leaves out, by kind. */
export const KERB_BANDS: Readonly<
  Record<
    AutoMovieArchetypeKerb.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeKerb.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  kerb: {
    height: AutoMovieArchetypeBand.metres(0.1, 0.15, KERB_UPSTAND),
    unitHeight: AutoMovieArchetypeBand.metres(
      KERB_BODY,
      KERB_BODY,
      `${KERB_HB2}: the bedded part included`,
    ),
    depth: AutoMovieArchetypeBand.metres(0.125, 0.125, KERB_HB2),
    length: AutoMovieArchetypeBand.metres(0.915, 0.915, KERB_HB2),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      72,
      72,
      `${KERB_HB2}: whole unit including the bedded part`,
    ),
  },
  step: {
    height: AutoMovieArchetypeBand.metres(
      0.196,
      0.196,
      `${KERB_IRC}: the riser's limit, which the model takes`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.254,
      0.254,
      `${KERB_IRC}: the tread's limit, which the model takes`,
    ),
  },
};
