import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { SALOON_DOOR_DOORS } from "./SALOON_DOOR_DOORS";

export const SALOON_DOOR_BANDS: Readonly<
  Record<"height" | "thickness", IAutoMovieModelValue>
> = {
  height: AutoMovieArchetypeBand.value(
    "m",
    40 * AutoMovieArchetypeUnits.INCH,
    SALOON_DOOR_DOORS,
  ),
  thickness: AutoMovieArchetypeBand.value(
    "m",
    0.75 * AutoMovieArchetypeUnits.INCH,
    SALOON_DOOR_DOORS,
  ),
};
