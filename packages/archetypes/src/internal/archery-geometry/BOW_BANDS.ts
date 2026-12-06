import { AutoMovieEngineGravity } from "@automovie/engine";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";
import { BOW_EASTON_SOURCE } from "./BOW_EASTON_SOURCE";
import { BOW_HORSE_BOW_SOURCE } from "./BOW_HORSE_BOW_SOURCE";
import { BOW_KSL_SOURCE } from "./BOW_KSL_SOURCE";
import { BOW_NOCK_BORROWED_SOURCE } from "./BOW_NOCK_BORROWED_SOURCE";
import { BOW_PAYNE_SOURCE } from "./BOW_PAYNE_SOURCE";
import { BOW_POWER_SOURCE } from "./BOW_POWER_SOURCE";
import { BOW_RISERS_SOURCE } from "./BOW_RISERS_SOURCE";
import { BOW_WARBOW_SOURCE } from "./BOW_WARBOW_SOURCE";

/**
 * The band of each free dimension of createBow a kind's model and draw
 * weight leave, by kind, with the sources they are read at: kept apart from the
 * producer so each file stays within its size. Read only as `AutoMovieArchetypeBow.BANDS`;
 * a recurve's brace is its model's (`AutoMovieArchetypeBow.BRACES`), and every band names
 * its source, one not read at its primary source provisional.
 */
export const BOW_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBow.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBow.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  longbow: {
    length: AutoMovieArchetypeBand.metres(
      1.67,
      66 * AutoMovieArchetypeUnits.INCH,
      BOW_WARBOW_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.metres(0.02979, 0.02979, BOW_WARBOW_SOURCE),
    nockHeight: AutoMovieArchetypeBand.metres(
      0.5 * AutoMovieArchetypeUnits.INCH,
      0.5 * AutoMovieArchetypeUnits.INCH,
      BOW_NOCK_BORROWED_SOURCE,
      true,
    ),
  },
  recurve: {
    depth: AutoMovieArchetypeBand.metres(0.03, 0.04, BOW_POWER_SOURCE, true),
    draw: AutoMovieArchetypeBand.of(
      "N",
      49 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      54 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      BOW_KSL_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.133,
      1.338,
      BOW_RISERS_SOURCE,
      true,
    ),
    nockHeight: AutoMovieArchetypeBand.metres(
      0.5 * AutoMovieArchetypeUnits.INCH,
      0.5 * AutoMovieArchetypeUnits.INCH,
      BOW_EASTON_SOURCE,
    ),
  },
  horseBow: {
    depth: AutoMovieArchetypeBand.metres(0.03, 0.04, BOW_POWER_SOURCE, true),
    brace: AutoMovieArchetypeBand.metres(0.14, 0.15, BOW_HORSE_BOW_SOURCE),
    nockHeight: AutoMovieArchetypeBand.metres(
      0.5 * AutoMovieArchetypeUnits.INCH,
      0.5 * AutoMovieArchetypeUnits.INCH,
      BOW_NOCK_BORROWED_SOURCE,
      true,
    ),
  },
  crossbow: {
    length: AutoMovieArchetypeBand.metres(
      30 * AutoMovieArchetypeUnits.INCH,
      30 * AutoMovieArchetypeUnits.INCH,
      `${BOW_PAYNE_SOURCE}: p. 101, the bow "Between extremes, 2 ft. 6 in."`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      1.5 * AutoMovieArchetypeUnits.INCH,
      1.5 * AutoMovieArchetypeUnits.INCH,
      `${BOW_PAYNE_SOURCE}: p. 93, the stock's "Thickness, 1½ in.", the fore-stock the bow hand takes`,
    ),
    brace: AutoMovieArchetypeBand.metres(
      5 * AutoMovieArchetypeUnits.INCH,
      5 * AutoMovieArchetypeUnits.INCH,
      `${BOW_PAYNE_SOURCE}: p. 116, "the front of the string should be 5 in. from the inside upper edge of the centre of the bow"`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      10 * AutoMovieArchetypeUnits.POUND,
      12 * AutoMovieArchetypeUnits.POUND,
      `${BOW_PAYNE_SOURCE}: p. 15, the sporting crossbow "from 10 lbs. to 12 lbs. if a cranequin"; Chapter XIX's crossbow, built here, is the sporting one, "of slightly larger size" in war`,
    ),
  },
};
