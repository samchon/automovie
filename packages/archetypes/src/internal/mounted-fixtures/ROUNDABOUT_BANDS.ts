import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { PLAYGROUND_ESTIMATE_SOURCE } from "../playground-mechanisms/PLAYGROUND_ESTIMATE_SOURCE";

/** The dimensions' bands. */
export const ROUNDABOUT_BANDS: Readonly<Record<AutoMovieArchetypeRoundabout.Dimension, IAutoMovieModelBand>> = {
  radius: AutoMovieArchetypeBand.metres(
    0.8,
    1.5,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
  height: AutoMovieArchetypeBand.metres(
    0.1,
    0.2,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    30,
    80,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
};
