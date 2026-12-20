import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { WALKER_SOURCE } from "./WALKER_SOURCE";

/**
 * The band of each of a walker's free dimensions; its height is its model's
 * own handle height range, `WALKER_HANDLE_HEIGHTS`.
 */
export const WALKER_BANDS: Readonly<
  Record<"width", IAutoMovieModelBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    24 * AutoMovieArchetypeUnits.INCH,
    24 * AutoMovieArchetypeUnits.INCH,
    WALKER_SOURCE,
  ),
};
