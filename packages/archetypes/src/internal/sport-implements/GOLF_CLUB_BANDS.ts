import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { GOLF_CLUB_GRIP } from "./GOLF_CLUB_GRIP";
import { GOLF_CLUB_RANDA_SOURCE } from "./GOLF_CLUB_RANDA_SOURCE";
import { MAKER_UNREAD_SOURCE } from "./MAKER_UNREAD_SOURCE";

/** The band of each free dimension, by kind. */
export const GOLF_CLUB_BANDS: Readonly<
  Record<
    AutoMovieArchetypeGolfClub.Kind,
    Readonly<
      Record<AutoMovieArchetypeGolfClub.Dimension, IAutoMovieModelBand>
    >
  >
> = {
  driver: {
    length: AutoMovieArchetypeBand.metres(
      45.5 * AutoMovieArchetypeUnits.INCH,
      46 * AutoMovieArchetypeUnits.INCH,
      "PING G440 MAX driver, standard 45 1/2 and 46 in by shaft (https://ping.com/clubs/drivers/g440-max), inside the R&A rule 2.1c's 48 in",
    ),
    headWidth: AutoMovieArchetypeBand.metres(
      0.11,
      5 * AutoMovieArchetypeUnits.INCH,
      `${GOLF_CLUB_RANDA_SOURCE}, 2.4b(i): a wood's head at most 5 in from heel to toe; the narrower end ${MAKER_UNREAD_SOURCE}`,
      true,
    ),
    headDepth: AutoMovieArchetypeBand.metres(
      0.1,
      0.12,
      `${GOLF_CLUB_RANDA_SOURCE}, 2.4b(i): less than the heel to toe; the band ${MAKER_UNREAD_SOURCE}`,
      true,
    ),
    gripDiameter: GOLF_CLUB_GRIP,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.29,
      0.33,
      `PING G440 head of 203 g (https://ping.com/clubs/drivers/g440-k) with a 50 g class shaft; the grip's mass ${MAKER_UNREAD_SOURCE}`,
      true,
    ),
  },
  iron: {
    length: AutoMovieArchetypeBand.metres(
      37 * AutoMovieArchetypeUnits.INCH,
      37 * AutoMovieArchetypeUnits.INCH,
      "PING G440 7-iron, 37 in (https://ping.com/clubs/irons/g440)",
    ),
    headWidth: AutoMovieArchetypeBand.metres(
      0.075,
      0.085,
      MAKER_UNREAD_SOURCE,
      true,
    ),
    headDepth: AutoMovieArchetypeBand.metres(
      0.02,
      0.03,
      MAKER_UNREAD_SOURCE,
      true,
    ),
    gripDiameter: GOLF_CLUB_GRIP,
    mass: AutoMovieArchetypeBand.of("kg", 0.4, 0.45, MAKER_UNREAD_SOURCE, true),
  },
  putter: {
    length: AutoMovieArchetypeBand.metres(
      33 * AutoMovieArchetypeUnits.INCH,
      35 * AutoMovieArchetypeUnits.INCH,
      "PING putters, the G Le4 Anser 2D's 33 in and the 2024 Anser D's 35 in standard lengths (https://ping.com/en-us/golf-clubs/womens/g-le4-anser-2d-putter, https://ping.com/en-us/golf-clubs/putters/2024-2023-anser-d-putter)",
    ),
    headWidth: AutoMovieArchetypeBand.metres(
      0.1,
      0.12,
      `${GOLF_CLUB_RANDA_SOURCE}, 2.4b(iii): a putter's head at most 7 in from heel to toe; the band ${MAKER_UNREAD_SOURCE}`,
      true,
    ),
    headDepth: AutoMovieArchetypeBand.metres(
      0.025,
      0.08,
      MAKER_UNREAD_SOURCE,
      true,
    ),
    gripDiameter: GOLF_CLUB_GRIP,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.5,
      0.52,
      "PING Anser heads of 350 to 365 g (https://ping.com/en-us/golf-clubs/putters/2024-2023-anser-d-putter) with a shaft and a grip whose mass no source read gives",
      true,
    ),
  },
};
