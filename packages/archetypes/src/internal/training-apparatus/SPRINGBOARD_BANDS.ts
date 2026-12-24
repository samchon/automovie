import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { SPRINGBOARD_FIG_SOURCE } from "../balance-apparatus/SPRINGBOARD_FIG_SOURCE";

/** The band of each springboard dimension. */
export const SPRINGBOARD_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeSpringboard.Dimension, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeBand.metres(1.19, 1.21, SPRINGBOARD_FIG_SOURCE),
  width: AutoMovieArchetypeBand.metres(0.59, 0.61, SPRINGBOARD_FIG_SOURCE),
  height: AutoMovieArchetypeBand.metres(0.19, 0.21, SPRINGBOARD_FIG_SOURCE),
  front: AutoMovieArchetypeBand.metres(0.025, 0.035, SPRINGBOARD_FIG_SOURCE),
  crest: AutoMovieArchetypeBand.metres(0.75, 0.95, SPRINGBOARD_FIG_SOURCE),
  arch: AutoMovieArchetypeBand.metres(0.03, 0.04, SPRINGBOARD_FIG_SOURCE),
};
