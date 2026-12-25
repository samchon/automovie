import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { noted } from "../authored-measures/noted";
import { PRAM_BUGABOO_SOURCE } from "../wheeled-carriages/PRAM_BUGABOO_SOURCE";
import { PRAM_WHEEL } from "./PRAM_WHEEL";

/** The band of each free dimension. */
export const PRAM_BANDS: Readonly<
  Record<AutoMovieArchetypePram.DrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>
> = {
  length: AutoMovieArchetypeBand.value(
    "m",
    36.6 * AutoMovieArchetypeUnits.INCH,
    PRAM_BUGABOO_SOURCE,
  ),
  width: AutoMovieArchetypeBand.value(
    "m",
    23.6 * AutoMovieArchetypeUnits.INCH,
    PRAM_BUGABOO_SOURCE,
  ),
  handleHeight: AutoMovieArchetypeBand.value(
    "m",
    41.3 * AutoMovieArchetypeUnits.INCH,
    noted(PRAM_BUGABOO_SOURCE, "its height open, the push bar's"),
  ),
  frontWheelDiameter: AutoMovieArchetypeBand.value(
    "m",
    2 * PRAM_WHEEL.front,
    PRAM_BUGABOO_SOURCE,
  ),
  rearWheelDiameter: AutoMovieArchetypeBand.value(
    "m",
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
