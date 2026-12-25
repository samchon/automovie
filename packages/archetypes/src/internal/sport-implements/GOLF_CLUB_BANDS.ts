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
      {
        type: "web",
        title: "PING G440 MAX driver",
        address: "https://ping.com/clubs/drivers/g440-max",
        reads: "standard 45 1/2 and 46 in by shaft, inside the R&A rule 2.1c's 48 in",
      },
    ),
  },
  iron: {},
  putter: {
    length: AutoMovieArchetypeBand.metres(
      33 * AutoMovieArchetypeUnits.INCH,
      35 * AutoMovieArchetypeUnits.INCH,
      {
        type: "several",
        sources: [
          {
            type: "web",
            title: "PING, G Le4 Anser 2D putter",
            address: "https://ping.com/en-us/golf-clubs/womens/g-le4-anser-2d-putter",
            reads: "a standard length of 33 in",
          },
          {
            type: "web",
            title: "PING, 2024 Anser D putter",
            address: "https://ping.com/en-us/golf-clubs/putters/2024-2023-anser-d-putter",
            reads: "a standard length of 35 in",
          },
        ],
      },
    ),
  },
};
