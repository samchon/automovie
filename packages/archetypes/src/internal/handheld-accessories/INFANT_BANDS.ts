import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeInfant } from "../../models/props/equipment/AutoMovieArchetypeInfant";
import { INFANT_STAGED_SOURCE } from "./INFANT_STAGED_SOURCE";

/** Staged bands. */
export const INFANT_BANDS: Readonly<
  Record<AutoMovieArchetypeInfant.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(0.42, 0.5, INFANT_STAGED_SOURCE, true),
  head: AutoMovieArchetypeBand.metres(0.11, 0.13, INFANT_STAGED_SOURCE, true),
  mass: AutoMovieArchetypeBand.of("kg", 3, 5, INFANT_STAGED_SOURCE, true),
};
