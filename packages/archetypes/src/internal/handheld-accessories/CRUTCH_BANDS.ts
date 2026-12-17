import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCrutch } from "../../props/equipment/AutoMovieArchetypeCrutch";
import { CRUTCH_SOURCE } from "../mobility-aid-geometry/CRUTCH_SOURCE";

/** The measured adjustment envelope of the selected object. */
export const CRUTCH_BANDS: Readonly<
  Record<AutoMovieArchetypeCrutch.Dimension, IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    29.8 * AutoMovieArchetypeUnits.INCH,
    38 * AutoMovieArchetypeUnits.INCH,
    CRUTCH_SOURCE,
  ),
};
