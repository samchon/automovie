import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/**
 * The mass band shared by every event: an estimate of a painted or metal
 * marking.
 */
export const THROWING_CIRCLE_MASS: IAutoMovieModelBand = AutoMovieArchetypeBand.of(
  "kg",
  5,
  20,
  "an estimate of the marking alone",
  true,
);
