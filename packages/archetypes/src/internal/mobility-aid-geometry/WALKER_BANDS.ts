import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { WALKER_SOURCE } from "./WALKER_SOURCE";

/**
 * The band of each of a published walker's dimensions; its height is its
 * model's own handle height range, `WALKER_HANDLE_HEIGHTS`. Drive's 10210 and
 * 10211 roll on five-inch wheels in front and stand on plain feet behind.
 */
export const WALKER_BANDS: Readonly<
  Record<"width" | "wheelDiameter", IAutoMovieModelBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    24 * AutoMovieArchetypeUnits.INCH,
    24 * AutoMovieArchetypeUnits.INCH,
    WALKER_SOURCE,
  ),
  wheelDiameter: AutoMovieArchetypeBand.metres(
    5 * AutoMovieArchetypeUnits.INCH,
    5 * AutoMovieArchetypeUnits.INCH,
    WALKER_SOURCE,
  ),
};
