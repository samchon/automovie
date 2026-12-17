import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";

/**
 * Admitted digital display lengths.
 */
export const STAGE_BLADE_LENGTH: IAutoMovieModelBand = AutoMovieArchetypeBand.metres(
  0.55,
  1.45,
  "Authored digital display scale for padded blade props.",
  true,
);
