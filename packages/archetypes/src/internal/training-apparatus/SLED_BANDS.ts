import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SLED_UNREAD } from "../load-models/SLED_UNREAD";

/** The band of the push sled's pole spacing. */
export const SLED_BANDS: Readonly<Record<"spacing", IAutoMovieArchetypeBand>> = {
  // Inside the narrowest base less a pole, so both poles stand on it.
  spacing: AutoMovieArchetypeBand.metres(0.45, 0.53, SLED_UNREAD, true),
};
