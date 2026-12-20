import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";

/** The band of each free dimension, by kind. */
export const GOLF_CLUB_BANDS: Readonly<
  Record<
    AutoMovieArchetypeGolfClub.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeGolfClub.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  driver: {
    length: AutoMovieArchetypeBand.metres(
      45.5 * AutoMovieArchetypeUnits.INCH,
      46 * AutoMovieArchetypeUnits.INCH,
      "PING G440 MAX driver, standard 45 1/2 and 46 in by shaft (https://ping.com/clubs/drivers/g440-max), inside the R&A rule 2.1c's 48 in",
    ),

  },
  iron: {
    length: AutoMovieArchetypeBand.metres(
      37 * AutoMovieArchetypeUnits.INCH,
      37 * AutoMovieArchetypeUnits.INCH,
      "PING G440 7-iron, 37 in (https://ping.com/clubs/irons/g440)",
    ),

  },
  putter: {
    length: AutoMovieArchetypeBand.metres(
      33 * AutoMovieArchetypeUnits.INCH,
      35 * AutoMovieArchetypeUnits.INCH,
      "PING putters, the G Le4 Anser 2D's 33 in and the 2024 Anser D's 35 in standard lengths (https://ping.com/en-us/golf-clubs/womens/g-le4-anser-2d-putter, https://ping.com/en-us/golf-clubs/putters/2024-2023-anser-d-putter)",
    ),

  },
};
