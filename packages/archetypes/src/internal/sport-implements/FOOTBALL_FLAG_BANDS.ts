import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** What the IFAF Flag Football Rules allow of a flag. */
export const FOOTBALL_FLAG_BANDS: Readonly<
  Record<AutoMovieArchetypeFootballFlag.Size, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    15 * INCH,
    16 * INCH,
    "IFAF Flag Football Rules, a flag 15 to 16 in long",
  ),
  width: AutoMovieArchetypeBand.metres(
    1.8 * INCH,
    2 * INCH,
    "IFAF Flag Football Rules, a flag 1.8 to 2.0 in wide",
  ),
  thickness: AutoMovieArchetypeBand.metres(
    0.02 * INCH,
    0.1 * INCH,
    "IFAF Flag Football Rules, a flag 0.02 to 0.10 in thick",
  ),
};
