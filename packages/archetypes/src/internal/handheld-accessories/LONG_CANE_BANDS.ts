import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeLongCane } from "../../models/props/equipment/AutoMovieArchetypeLongCane";
import { LONG_CANE_LENGTH_SOURCE } from "../mobility-aid-geometry/LONG_CANE_LENGTH_SOURCE";
import { LONG_CANE_MASS_SOURCE } from "../mobility-aid-geometry/LONG_CANE_MASS_SOURCE";
import { LONG_CANE_SHAFT_SOURCE } from "../mobility-aid-geometry/LONG_CANE_SHAFT_SOURCE";

/** The sourced bands. */
export const LONG_CANE_BANDS: Readonly<
  Record<AutoMovieArchetypeLongCane.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    36 * AutoMovieArchetypeUnits.INCH,
    60 * AutoMovieArchetypeUnits.INCH,
    LONG_CANE_LENGTH_SOURCE,
  ),
  diameter: AutoMovieArchetypeBand.metres(0.013, 0.013, LONG_CANE_SHAFT_SOURCE),
  mass: AutoMovieArchetypeBand.of("kg", 0.2, 0.2, LONG_CANE_MASS_SOURCE),
};
