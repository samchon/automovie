import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";
import { HEAVY_BAG_EVERLAST_SOURCE } from "../suspended-apparatus/HEAVY_BAG_EVERLAST_SOURCE";

/** The band of each heavy bag dimension. */
export const HEAVY_BAG_BANDS: Readonly<
  Record<AutoMovieArchetypeHeavyBag.Dimension, IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    46 * AutoMovieArchetypeUnits.INCH,
    59 * AutoMovieArchetypeUnits.INCH,
    HEAVY_BAG_EVERLAST_SOURCE,
    true,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    13 * AutoMovieArchetypeUnits.INCH,
    14.5 * AutoMovieArchetypeUnits.INCH,
    HEAVY_BAG_EVERLAST_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    100 * AutoMovieArchetypeUnits.POUND,
    100 * AutoMovieArchetypeUnits.POUND,
    `${HEAVY_BAG_EVERLAST_SOURCE}: 100 lb`,
    true,
  ),
};
