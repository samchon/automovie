import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { OBSTACLE_CROWD } from "./OBSTACLE_CROWD";
import { OBSTACLE_JERSEY } from "./OBSTACLE_JERSEY";
import { OBSTACLE_LAVI } from "./OBSTACLE_LAVI";
import { OBSTACLE_SANDBAG } from "./OBSTACLE_SANDBAG";
import { OBSTACLE_TIE } from "./OBSTACLE_TIE";

/**
 * The band of each free dimension of AutoMovieArchetypeObstacle, by kind.
 */
export const OBSTACLE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeObstacle.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeObstacle.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  crosstie: {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      70,
      110,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}; its sizes by ${OBSTACLE_TIE}`,
      true,
    ),
  },
  sandbag: {
    length: AutoMovieArchetypeBand.metres(
      AutoMovieArchetypeUnits.FOOT,
      AutoMovieArchetypeUnits.FOOT,
      OBSTACLE_SANDBAG,
    ),
    height: AutoMovieArchetypeBand.metres(
      AutoMovieArchetypeUnits.FOOT / 3,
      AutoMovieArchetypeUnits.FOOT / 3,
      `${OBSTACLE_SANDBAG}: a third of a foot`,
    ),
    width: AutoMovieArchetypeBand.metres(
      (2.5 * AutoMovieArchetypeUnits.FOOT) / 3,
      (2.5 * AutoMovieArchetypeUnits.FOOT) / 3,
      `${OBSTACLE_SANDBAG}: a third of 2-1/2 ft`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      35 * AutoMovieArchetypeUnits.POUND,
      50 * AutoMovieArchetypeUnits.POUND,
      "filled sandbags of 35 to 50 lb, as search results give USACE district brochures; not read",
      true,
    ),
  },
  jerseyBarrier: {
    length: AutoMovieArchetypeBand.metres(
      3 * AutoMovieArchetypeUnits.FOOT,
      30 * AutoMovieArchetypeUnits.FOOT,
      OBSTACLE_JERSEY,
    ),
    height: AutoMovieArchetypeBand.metres(
      32 * AutoMovieArchetypeUnits.INCH,
      32 * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_JERSEY,
    ),
    width: AutoMovieArchetypeBand.metres(
      24 * AutoMovieArchetypeUnits.INCH,
      24 * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_JERSEY,
    ),
    top: AutoMovieArchetypeBand.metres(
      6 * AutoMovieArchetypeUnits.INCH,
      6 * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_JERSEY,
    ),
    curb: AutoMovieArchetypeBand.metres(
      3 * AutoMovieArchetypeUnits.INCH,
      3 * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_JERSEY,
    ),
    lowerFace: AutoMovieArchetypeBand.metres(
      10 * AutoMovieArchetypeUnits.INCH,
      10 * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_JERSEY,
    ),
    massPerMetre: AutoMovieArchetypeBand.of(
      "kg",
      (450 * AutoMovieArchetypeUnits.POUND) / AutoMovieArchetypeUnits.FOOT,
      (550 * AutoMovieArchetypeUnits.POUND) / AutoMovieArchetypeUnits.FOOT,
      `${OBSTACLE_JERSEY}, per metre`,
    ),
  },
  crowdBarrier: {
    length: AutoMovieArchetypeBand.metres(
      7.5 * AutoMovieArchetypeUnits.FOOT,
      7.5 * AutoMovieArchetypeUnits.FOOT,
      OBSTACLE_CROWD,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      43 * AutoMovieArchetypeUnits.INCH,
      43 * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_CROWD,
      true,
    ),
    tube: AutoMovieArchetypeBand.metres(
      1.5 * AutoMovieArchetypeUnits.INCH,
      1.5 * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_CROWD,
      true,
    ),
    spacing: AutoMovieArchetypeBand.metres(
      4 * AutoMovieArchetypeUnits.INCH,
      4 * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_CROWD,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      23.5 * AutoMovieArchetypeUnits.POUND,
      34 * AutoMovieArchetypeUnits.POUND,
      OBSTACLE_CROWD,
      true,
    ),
  },
  ropeAndPosts: {
    length: AutoMovieArchetypeBand.metres(
      6 * AutoMovieArchetypeUnits.FOOT,
      6 * AutoMovieArchetypeUnits.FOOT,
      OBSTACLE_LAVI,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      40 * AutoMovieArchetypeUnits.INCH,
      40 * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_LAVI,
      true,
    ),
    post: AutoMovieArchetypeBand.metres(
      (2 + 3 / 4) * AutoMovieArchetypeUnits.INCH,
      (2 + 3 / 4) * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_LAVI,
      true,
    ),
    base: AutoMovieArchetypeBand.metres(
      (14 + 1 / 2) * AutoMovieArchetypeUnits.INCH,
      (14 + 1 / 2) * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_LAVI,
      true,
    ),
    ropeDiameter: AutoMovieArchetypeBand.metres(
      1.5 * AutoMovieArchetypeUnits.INCH,
      1.5 * AutoMovieArchetypeUnits.INCH,
      OBSTACLE_LAVI,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      15,
      25,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
