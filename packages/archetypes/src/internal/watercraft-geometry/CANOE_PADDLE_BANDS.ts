import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeCanoePaddle } from "../../vehicles/water/AutoMovieArchetypeCanoePaddle";
import { CANOE_PADDLE_SOURCE } from "./CANOE_PADDLE_SOURCE";

/** Fixed 56-inch model envelope, blade dimensions and product mass. */
export const CANOE_PADDLE_BANDS: Readonly<
  Record<AutoMovieArchetypeCanoePaddle.Dimension, IAutoMovieArchetypeBand>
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
