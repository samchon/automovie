import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/** The band of the free dimension. */
export const SURFBOARD_BANDS: Readonly<Record<"mass", IAutoMovieModelBand>> = {
  mass: AutoMovieArchetypeBand.of(
    "kg",
    2.5,
    3.5,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
