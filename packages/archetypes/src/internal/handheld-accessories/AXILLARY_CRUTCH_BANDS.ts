import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AXILLARY_CRUTCH_LENGTH_SOURCE } from "../mobility-aid-geometry/AXILLARY_CRUTCH_LENGTH_SOURCE";

/** The sourced bands. */
export const AXILLARY_CRUTCH_BANDS: Readonly<
  Record<"length", IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    45 * AutoMovieArchetypeUnits.INCH,
    61 * AutoMovieArchetypeUnits.INCH,
    AXILLARY_CRUTCH_LENGTH_SOURCE,
  ),
};
