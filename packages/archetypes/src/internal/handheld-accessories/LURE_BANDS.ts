import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { LURE_LURE_SOURCE } from "../hand-tool-geometry/LURE_LURE_SOURCE";

/** The sourced bands. */
export const LURE_BANDS: Readonly<
  Record<AutoMovieArchetypeLure.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(0.02, 0.05, LURE_LURE_SOURCE),
  mass: AutoMovieArchetypeBand.of("kg", 0.0025, 0.013, LURE_LURE_SOURCE),
};
