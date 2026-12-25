import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { CANOE_PADDLE_SOURCE } from "./CANOE_PADDLE_SOURCE";

/** The read 56-inch paddle's length, blade and mass. */
export const CANOE_PADDLE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeCanoePaddle.Dimension, IAutoMovieModelValue>>
> = {
  length: AutoMovieArchetypeBand.value(
    "m",
    56 * AutoMovieArchetypeUnits.INCH,
    CANOE_PADDLE_SOURCE,
  ),
  bladeLength: AutoMovieArchetypeBand.value(
    "m",
    19 * AutoMovieArchetypeUnits.INCH,
    CANOE_PADDLE_SOURCE,
  ),
  bladeWidth: AutoMovieArchetypeBand.value(
    "m",
    8.2 * AutoMovieArchetypeUnits.INCH,
    CANOE_PADDLE_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.value("kg", 0.68, CANOE_PADDLE_SOURCE),
};
