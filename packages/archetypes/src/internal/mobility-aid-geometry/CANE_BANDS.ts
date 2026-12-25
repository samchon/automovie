import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { CANE_SOURCE } from "./CANE_SOURCE";

/** The band of each of a cane's free dimensions. */
export const CANE_BANDS: Readonly<
  Record<"height" | "diameter", IAutoMovieModelBand | IAutoMovieModelValue>
> = {
  height: AutoMovieArchetypeBand.metres(
    30 * AutoMovieArchetypeUnits.INCH,
    39 * AutoMovieArchetypeUnits.INCH,
    CANE_SOURCE,
  ),
  diameter: AutoMovieArchetypeBand.value(
    "m",
    0.75 * AutoMovieArchetypeUnits.INCH,
    CANE_SOURCE,
  ),
};
