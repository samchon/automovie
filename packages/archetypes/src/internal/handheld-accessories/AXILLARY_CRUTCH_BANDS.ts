import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeAxillaryCrutch } from "../../props/AutoMovieArchetypeAxillaryCrutch";
import { AXILLARY_CRUTCH_LENGTH_SOURCE } from "../mobility-aid-geometry/AXILLARY_CRUTCH_LENGTH_SOURCE";
import { AXILLARY_CRUTCH_MASS_SOURCE } from "../mobility-aid-geometry/AXILLARY_CRUTCH_MASS_SOURCE";
import { AXILLARY_CRUTCH_TUBE_SOURCE } from "../mobility-aid-geometry/AXILLARY_CRUTCH_TUBE_SOURCE";

/** The sourced bands. */
export const AXILLARY_CRUTCH_BANDS: Readonly<
  Record<AutoMovieArchetypeAxillaryCrutch.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    45 * AutoMovieArchetypeUnits.INCH,
    61 * AutoMovieArchetypeUnits.INCH,
    AXILLARY_CRUTCH_LENGTH_SOURCE,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    0.022,
    0.022,
    AXILLARY_CRUTCH_TUBE_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    1,
    1,
    AXILLARY_CRUTCH_MASS_SOURCE,
  ),
};
