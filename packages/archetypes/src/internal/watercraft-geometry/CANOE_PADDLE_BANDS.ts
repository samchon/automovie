import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { CANOE_PADDLE_SOURCE } from "./CANOE_PADDLE_SOURCE";

/** Fixed 56-inch model envelope, blade dimensions and product mass. */
export const CANOE_PADDLE_BANDS: Readonly<
  Record<Exclude<AutoMovieArchetypeCanoePaddle.Dimension, "gripSetback">, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    56 * AutoMovieArchetypeUnits.INCH,
    56 * AutoMovieArchetypeUnits.INCH,
    CANOE_PADDLE_SOURCE,
  ),
  bladeLength: AutoMovieArchetypeBand.metres(
    19 * AutoMovieArchetypeUnits.INCH,
    19 * AutoMovieArchetypeUnits.INCH,
    CANOE_PADDLE_SOURCE,
  ),
  bladeWidth: AutoMovieArchetypeBand.metres(
    8.2 * AutoMovieArchetypeUnits.INCH,
    8.2 * AutoMovieArchetypeUnits.INCH,
    CANOE_PADDLE_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of("kg", 0.68, 0.68, CANOE_PADDLE_SOURCE),
};
