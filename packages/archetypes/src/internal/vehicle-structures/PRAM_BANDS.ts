import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { PRAM_BUGABOO_SOURCE } from "../wheeled-carriages/PRAM_BUGABOO_SOURCE";
import { PRAM_WHEEL } from "./PRAM_WHEEL";

/** The band of each free dimension. */
export const PRAM_BANDS: Readonly<
  Record<AutoMovieArchetypePram.DrawnDimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    36.6 * AutoMovieArchetypeUnits.INCH,
    36.6 * AutoMovieArchetypeUnits.INCH,
    PRAM_BUGABOO_SOURCE,
  ),
  width: AutoMovieArchetypeBand.metres(
    23.6 * AutoMovieArchetypeUnits.INCH,
    23.6 * AutoMovieArchetypeUnits.INCH,
    PRAM_BUGABOO_SOURCE,
  ),
  handleHeight: AutoMovieArchetypeBand.metres(
    41.3 * AutoMovieArchetypeUnits.INCH,
    41.3 * AutoMovieArchetypeUnits.INCH,
    `${PRAM_BUGABOO_SOURCE}: its height open, the push bar's`,
  ),
  frontWheelDiameter: AutoMovieArchetypeBand.metres(
    2 * PRAM_WHEEL.front,
    2 * PRAM_WHEEL.front,
    PRAM_BUGABOO_SOURCE,
  ),
  rearWheelDiameter: AutoMovieArchetypeBand.metres(
    2 * PRAM_WHEEL.rear,
    2 * PRAM_WHEEL.rear,
    PRAM_BUGABOO_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    22.9 * AutoMovieArchetypeUnits.POUND,
    27.8 * AutoMovieArchetypeUnits.POUND,
    PRAM_BUGABOO_SOURCE,
  ),
};
