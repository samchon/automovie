import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/**
 * A shared set scale for staging families of different apparent heights.
 */
export const STAGE_SHAFT_HEIGHT: IAutoMovieModelBand = AutoMovieArchetypeBand.metres(
  0.55,
  2.4,
  "Authored digital stage prop scale.",
  true,
);
