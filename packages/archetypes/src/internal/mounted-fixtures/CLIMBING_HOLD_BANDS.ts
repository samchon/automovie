import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { CLIMBING_HOLD_PROFILE } from "../building-access/CLIMBING_HOLD_PROFILE";

/** Authored size limits for the coarse set geometry. */
export const CLIMBING_HOLD_BANDS: Readonly<Record<AutoMovieArchetypeClimbingHold.Dimension, IAutoMovieModelBand>> = {
  width: AutoMovieArchetypeBand.metres(0.05, 0.28, CLIMBING_HOLD_PROFILE, true),
  rise: AutoMovieArchetypeBand.metres(0.02, 0.08, CLIMBING_HOLD_PROFILE, true),
  depth: AutoMovieArchetypeBand.metres(0.04, 0.24, CLIMBING_HOLD_PROFILE, true),
  mass: AutoMovieArchetypeBand.of("kg", 0.1, 2, CLIMBING_HOLD_PROFILE, true),
};
