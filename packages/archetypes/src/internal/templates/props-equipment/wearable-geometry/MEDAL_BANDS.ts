import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMedal } from "../../../../templates/props/AutoMovieArchetypeMedal";
import { MEDAL_MEDAL_SOURCE } from "./MEDAL_MEDAL_SOURCE";
import { MEDAL_RIBBON_SOURCE } from "./MEDAL_RIBBON_SOURCE";

/** The band of each main size, drawn where the author states none. */
export const MEDAL_BANDS: Readonly<
  Record<AutoMovieArchetypeMedal.MainDimension, IAutoMovieModelBand>
> = {
  diameter: AutoMovieArchetypeDraw.band("m", 
    3 * AutoMovieArchetypeUnits.INCH,
    0.085,
    MEDAL_MEDAL_SOURCE,
  ),
  ribbon: AutoMovieArchetypeDraw.band("m", 
    15 * AutoMovieArchetypeUnits.INCH,
    17.5 * AutoMovieArchetypeUnits.INCH,
    MEDAL_RIBBON_SOURCE,
  ),
  mass: AutoMovieArchetypeDraw.band("kg", 0.45, 0.556, MEDAL_MEDAL_SOURCE),
};
