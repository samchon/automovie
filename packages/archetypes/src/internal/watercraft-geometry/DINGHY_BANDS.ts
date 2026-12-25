import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { DINGHY_HULL_SOURCE } from "./DINGHY_HULL_SOURCE";

/**
 * Fixed reference hull envelope and mainsail area from the RS Feva Mk2
 * specifications. Complete rigged mass is supplied by the author.
 */
export const DINGHY_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeDinghy.Dimension, IAutoMovieModelValue>>
> = {
  length: AutoMovieArchetypeBand.value("m", 3.64, DINGHY_HULL_SOURCE),
  beam: AutoMovieArchetypeBand.value("m", 1.42, DINGHY_HULL_SOURCE),
  mainArea: AutoMovieArchetypeBand.value(
    "m2",
    5.5,
    DINGHY_HULL_SOURCE,
  ),
};
