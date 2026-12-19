import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { SLED_UNREAD } from "../load-models/SLED_UNREAD";

/** The band of the push sled's pole spacing. */
export const SLED_BANDS: Readonly<Record<"spacing", IAutoMovieModelBand>> = {
  // Inside the narrowest base less a pole, so both poles stand on it.
  spacing: AutoMovieArchetypeBand.metres(0.45, 0.53, SLED_UNREAD, true),
};
