import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { SKI_ROSSIGNOL_SOURCE } from "../wearable-geometry/SKI_ROSSIGNOL_SOURCE";

/** The band of the one ski dimension that is drawn. */
export const SKI_BANDS: Readonly<Record<"thickness", IAutoMovieModelBand>> = {
  thickness: AutoMovieArchetypeBand.metres(0.015, 0.03, SKI_ROSSIGNOL_SOURCE),
};
