import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { OBSTACLE_JERSEY } from "./OBSTACLE_JERSEY";
import { OBSTACLE_SANDBAG } from "./OBSTACLE_SANDBAG";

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
  crosstie: {},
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
      "kg/m",
      (450 * AutoMovieArchetypeUnits.POUND) / AutoMovieArchetypeUnits.FOOT,
      (550 * AutoMovieArchetypeUnits.POUND) / AutoMovieArchetypeUnits.FOOT,
      `${OBSTACLE_JERSEY}, per metre`,
    ),
  },
  crowdBarrier: {},
  ropeAndPosts: {},
};
