import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { RAKE_STAGED_SOURCE } from "./RAKE_STAGED_SOURCE";

/** The rake's staged bands. */
export const RAKE_BANDS: Readonly<
  Record<AutoMovieArchetypeRake.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(1.4, 1.65, RAKE_STAGED_SOURCE, true),
  width: AutoMovieArchetypeBand.metres(0.3, 0.42, RAKE_STAGED_SOURCE, true),
  mass: AutoMovieArchetypeBand.of("kg", 0.9, 1.6, RAKE_STAGED_SOURCE, true),
};
