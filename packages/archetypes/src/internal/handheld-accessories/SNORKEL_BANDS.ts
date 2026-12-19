import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";
import { SNORKEL_STAGED_SOURCE } from "../wearable-geometry/SNORKEL_STAGED_SOURCE";

/** Staging bands for the rise and mass of one snorkel. */
export const SNORKEL_BANDS: Readonly<
  Record<AutoMovieArchetypeSnorkel.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(0.32, 0.4, SNORKEL_STAGED_SOURCE, true),
  mass: AutoMovieArchetypeBand.of("kg", 0.1, 0.2, SNORKEL_STAGED_SOURCE, true),
};
