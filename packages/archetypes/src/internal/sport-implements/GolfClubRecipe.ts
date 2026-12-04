import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeGolfClub } from "../../sport/AutoMovieArchetypeGolfClub";
import { AutoMovieArchetypeGolfClubData } from "./AutoMovieArchetypeGolfClubData";

/*
 * The recipe values AutoMovieArchetypeGolfClub publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace GolfClubRecipe {
  /* Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeGolfClub.Kind[] = [
    "driver",
    "iron",
    "putter",
  ];

  /*
   * The head's height from the sole to the crown, metres, by kind: estimates
   * under the rules' 2.8 in for a wood.
   */
  export const HEAD_HEIGHT: Readonly<
    Record<AutoMovieArchetypeGolfClub.Kind, number>
  > = {
    driver: 0.06,
    iron: 0.05,
    putter: 0.03,
  };

  /* The shaft's diameter, metres: an estimate. */
  export const SHAFT: number = 0.013;

  /* The grip's length, metres: a common 10.5 in grip, an estimate. */
  export const GRIP_LENGTH: number = 10.5 * AutoMovieArchetypeUnits.INCH;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeGolfClub.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    headWidth: "m",
    headDepth: "m",
    gripDiameter: "m",
    mass: "kg",
  };

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeGolfClub.Kind,
      Readonly<
        Record<AutoMovieArchetypeGolfClub.Dimension, IAutoMovieArchetypeBand>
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
        `${AutoMovieArchetypeGolfClubData.RANDA}, 2.4b(i): a wood's head at most 5 in from heel to toe; the narrower end ${AutoMovieArchetypeGolfClubData.UNREAD}`,
        true,
      ),
      headDepth: AutoMovieArchetypeBand.metres(
        0.1,
        0.12,
        `${AutoMovieArchetypeGolfClubData.RANDA}, 2.4b(i): less than the heel to toe; the band ${AutoMovieArchetypeGolfClubData.UNREAD}`,
        true,
      ),
      gripDiameter: AutoMovieArchetypeGolfClubData.GRIP,
      mass: AutoMovieArchetypeGolfClubData.kg(
        0.29,
        0.33,
        `PING G440 head of 203 g (https://ping.com/clubs/drivers/g440-k) with a 50 g class shaft; the grip's mass ${AutoMovieArchetypeGolfClubData.UNREAD}`,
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
        AutoMovieArchetypeGolfClubData.UNREAD,
        true,
      ),
      headDepth: AutoMovieArchetypeBand.metres(
        0.02,
        0.03,
        AutoMovieArchetypeGolfClubData.UNREAD,
        true,
      ),
      gripDiameter: AutoMovieArchetypeGolfClubData.GRIP,
      mass: AutoMovieArchetypeGolfClubData.kg(
        0.4,
        0.45,
        AutoMovieArchetypeGolfClubData.UNREAD,
        true,
      ),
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
        `${AutoMovieArchetypeGolfClubData.RANDA}, 2.4b(iii): a putter's head at most 7 in from heel to toe; the band ${AutoMovieArchetypeGolfClubData.UNREAD}`,
        true,
      ),
      headDepth: AutoMovieArchetypeBand.metres(
        0.025,
        0.08,
        AutoMovieArchetypeGolfClubData.UNREAD,
        true,
      ),
      gripDiameter: AutoMovieArchetypeGolfClubData.GRIP,
      mass: AutoMovieArchetypeGolfClubData.kg(
        0.5,
        0.52,
        "PING Anser heads of 350 to 365 g (https://ping.com/en-us/golf-clubs/putters/2024-2023-anser-d-putter) with a shaft and a grip whose mass no source read gives",
        true,
      ),
    },
  };
}
