import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { DINGHY_HULL_SOURCE } from "./DINGHY_HULL_SOURCE";
import { DINGHY_MAIN_AREA } from "./DINGHY_MAIN_AREA";

/**
 * Fixed reference hull envelope and mainsail area from the RS Feva Mk2
 * specifications. Complete rigged mass is supplied by the author.
 */
export const DINGHY_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeDinghy.Dimension, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeBand.metres(3.64, 3.64, DINGHY_HULL_SOURCE),
  beam: AutoMovieArchetypeBand.metres(1.42, 1.42, DINGHY_HULL_SOURCE),
  mainArea: AutoMovieArchetypeBand.of(
    "m2",
    DINGHY_MAIN_AREA,
    DINGHY_MAIN_AREA,
    DINGHY_HULL_SOURCE,
  ),
};
