import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { ROCK_GRANITE } from "./ROCK_GRANITE";

/**
 * Granite's specific gravity, its mean density plus and minus one standard
 * deviation over water's 1 g/cm3.
 */
export const ROCK_GRAVITY: IAutoMovieModelBand = AutoMovieArchetypeBand.of(
  "",
  2.6,
  2.72,
  ROCK_GRANITE,
);
