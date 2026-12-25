import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMedal } from "../../models/props/equipment/AutoMovieArchetypeMedal";
import { MEDAL_MEDAL_SOURCE } from "./MEDAL_MEDAL_SOURCE";
import { MEDAL_RIBBON_SOURCE } from "./MEDAL_RIBBON_SOURCE";

/** The band of each main size, drawn where the author states none. */
export const MEDAL_BANDS: Readonly<
  Record<AutoMovieArchetypeMedal.MainDimension, IAutoMovieModelBand>
> = {
  diameter: AutoMovieArchetypeBand.metres(
    3 * AutoMovieArchetypeUnits.INCH,
    0.085,
    MEDAL_MEDAL_SOURCE,
  ),
  ribbon: AutoMovieArchetypeBand.metres(
    15 * AutoMovieArchetypeUnits.INCH,
    17.5 * AutoMovieArchetypeUnits.INCH,
    MEDAL_RIBBON_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of("kg", 0.45, 0.556, MEDAL_MEDAL_SOURCE),
};
