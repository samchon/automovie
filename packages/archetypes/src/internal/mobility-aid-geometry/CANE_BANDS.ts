import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { CANE_MASS_SOURCE } from "./CANE_MASS_SOURCE";
import { CANE_SOURCE } from "./CANE_SOURCE";

/** The band of each of a cane's free dimensions. */
export const CANE_BANDS: Readonly<
  Record<"height" | "diameter" | "mass", IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    30 * AutoMovieArchetypeUnits.INCH,
    39 * AutoMovieArchetypeUnits.INCH,
    CANE_SOURCE,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    0.75 * AutoMovieArchetypeUnits.INCH,
    0.75 * AutoMovieArchetypeUnits.INCH,
    CANE_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.85 * AutoMovieArchetypeUnits.POUND,
    0.85 * AutoMovieArchetypeUnits.POUND,
    CANE_MASS_SOURCE,
    true,
  ),
};
