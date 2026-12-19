import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/** The band of each free dimension. */
export const BEER_TAP_BANDS: Readonly<
  Record<AutoMovieArchetypeBeerTap.Dimension, IAutoMovieModelBand>
> = {
  mass: AutoMovieArchetypeBand.of(
    "kg",
    3,
    6,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
