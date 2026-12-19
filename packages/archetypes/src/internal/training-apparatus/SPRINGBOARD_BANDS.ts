import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { SPRINGBOARD_FIG_SOURCE } from "../balance-apparatus/SPRINGBOARD_FIG_SOURCE";

/** The band of each springboard dimension. */
export const SPRINGBOARD_BANDS: Readonly<
  Record<AutoMovieArchetypeSpringboard.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(1.2, 1.2, SPRINGBOARD_FIG_SOURCE),
  width: AutoMovieArchetypeBand.metres(0.6, 0.6, SPRINGBOARD_FIG_SOURCE),
  height: AutoMovieArchetypeBand.metres(0.2, 0.2, SPRINGBOARD_FIG_SOURCE),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    15,
    25,
    "an estimate of a wooden board with springs",
    true,
  ),
};
