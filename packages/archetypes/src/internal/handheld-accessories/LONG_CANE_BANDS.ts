import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { LONG_CANE_LENGTH_SOURCE } from "../mobility-aid-geometry/LONG_CANE_LENGTH_SOURCE";

/** The sourced bands. */
export const LONG_CANE_BANDS: Readonly<
  Record<"length", IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.9144, // 36 in
    1.524, // 60 in
    LONG_CANE_LENGTH_SOURCE,
  ),
};
