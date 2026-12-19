import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { SWIM_FIN_STAGED_SOURCE } from "./SWIM_FIN_STAGED_SOURCE";

/** The band of each free dimension. */
export const SWIM_FIN_BANDS: Readonly<
  Record<AutoMovieArchetypeSwimFin.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.3,
    0.45,
    SWIM_FIN_STAGED_SOURCE,
    true,
  ),
  width: AutoMovieArchetypeBand.metres(
    0.18,
    0.22,
    SWIM_FIN_STAGED_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of("kg", 0.6, 1, SWIM_FIN_STAGED_SOURCE, true),
};
