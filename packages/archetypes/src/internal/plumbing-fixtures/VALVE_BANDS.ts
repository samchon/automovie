import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/** The band of the free dimension. */
export const VALVE_BANDS: Readonly<Record<"mass", IAutoMovieModelBand>> = {
  mass: AutoMovieArchetypeBand.of(
    "kg",
    40,
    90,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
