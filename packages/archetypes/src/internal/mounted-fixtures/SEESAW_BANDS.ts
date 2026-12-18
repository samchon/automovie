import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { PLAYGROUND_ESTIMATE_SOURCE } from "../playground-mechanisms/PLAYGROUND_ESTIMATE_SOURCE";

/** The dimensions' bands. */
export const SEESAW_BANDS: Readonly<Record<AutoMovieArchetypeSeesaw.Dimension, IAutoMovieModelBand>> = {
  pivot: AutoMovieArchetypeBand.metres(
    0.45,
    0.65,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
  length: AutoMovieArchetypeBand.metres(
    2.8,
    3.8,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    20,
    60,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
};
