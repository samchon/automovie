import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_CARBINE_SOURCE } from "./LONG_GUN_CARBINE_SOURCE";
import { LONG_GUN_LEVER_SOURCE } from "./LONG_GUN_LEVER_SOURCE";
import { LONG_GUN_SHOTGUN_SOURCE } from "./LONG_GUN_SHOTGUN_SOURCE";

/**
 * The figures of each kind's published guns, one maker's each, which a `specimen`
 * leaves for its author's.
 */
export const LONG_GUN_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLongGun.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeLongGun.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  carbine: {
    length: AutoMovieArchetypeBand.metres(
      30.5 * AutoMovieArchetypeUnits.INCH,
      30.5 * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_CARBINE_SOURCE}: 30.5 in with the stock retracted, all three`,
    ),
    barrel: AutoMovieArchetypeBand.metres(
      14.5 * AutoMovieArchetypeUnits.INCH,
      14.5 * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_CARBINE_SOURCE}: 14.5 in`,
    ),
    travel: AutoMovieArchetypeBand.metres(
      (33.75 - 30.5) * AutoMovieArchetypeUnits.INCH,
      (33.75 - 30.5) * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_CARBINE_SOURCE}: 33.75 in extended less 30.5 in retracted`,
    ),
  },
  shotgun: {
    length: AutoMovieArchetypeBand.metres(
      39.5 * AutoMovieArchetypeUnits.INCH,
      39.5 * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_SHOTGUN_SOURCE}: 39.5 in`,
    ),
    barrel: AutoMovieArchetypeBand.metres(
      18.5 * AutoMovieArchetypeUnits.INCH,
      18.5 * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_SHOTGUN_SOURCE}: 18.5 in`,
    ),
    lengthOfPull: AutoMovieArchetypeBand.metres(
      13.87 * AutoMovieArchetypeUnits.INCH,
      13.87 * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_SHOTGUN_SOURCE}: 13.87 in`,
    ),
  },
  musket: {},
  rifle: {},
  leverAction: {
    length: AutoMovieArchetypeBand.metres(
      38.625 * AutoMovieArchetypeUnits.INCH,
      38.625 * AutoMovieArchetypeUnits.INCH,
      LONG_GUN_LEVER_SOURCE,
    ),
    barrel: AutoMovieArchetypeBand.metres(
      20.25 * AutoMovieArchetypeUnits.INCH,
      20.25 * AutoMovieArchetypeUnits.INCH,
      LONG_GUN_LEVER_SOURCE,
    ),
    lengthOfPull: AutoMovieArchetypeBand.metres(
      13.38 * AutoMovieArchetypeUnits.INCH,
      13.38 * AutoMovieArchetypeUnits.INCH,
      LONG_GUN_LEVER_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      7.5 * AutoMovieArchetypeUnits.POUND,
      7.5 * AutoMovieArchetypeUnits.POUND,
      LONG_GUN_LEVER_SOURCE,
    ),
  },
};
