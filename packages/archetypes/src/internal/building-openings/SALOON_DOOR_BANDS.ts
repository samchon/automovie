import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { SALOON_DOOR_DOORS } from "./SALOON_DOOR_DOORS";

export const SALOON_DOOR_BANDS: Readonly<
  Record<"height" | "thickness", IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    40 * AutoMovieArchetypeUnits.INCH,
    40 * AutoMovieArchetypeUnits.INCH,
    SALOON_DOOR_DOORS,
  ),
  thickness: AutoMovieArchetypeBand.metres(
    0.75 * AutoMovieArchetypeUnits.INCH,
    0.75 * AutoMovieArchetypeUnits.INCH,
    SALOON_DOOR_DOORS,
  ),
};
