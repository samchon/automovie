import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { LONG_CANE_LENGTH_SOURCE } from "../mobility-aid-geometry/LONG_CANE_LENGTH_SOURCE";

/** The sourced bands. */
export const LONG_CANE_BANDS: Readonly<
  Record<"length", IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    36 * AutoMovieArchetypeUnits.INCH,
    60 * AutoMovieArchetypeUnits.INCH,
    LONG_CANE_LENGTH_SOURCE,
  ),
};
