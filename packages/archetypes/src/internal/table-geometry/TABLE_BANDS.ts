import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { TABLE_ADM } from "./TABLE_ADM";
import { TABLE_EN527 } from "./TABLE_EN527";
import { TABLE_NKBA } from "./TABLE_NKBA";
import { TABLE_RIMFORSA } from "./TABLE_RIMFORSA";
import { TABLE_SEATING } from "./TABLE_SEATING";
import { TABLE_SERVICE } from "./TABLE_SERVICE";
import { TABLE_SILHOUETTE } from "./TABLE_SILHOUETTE";
import { TABLE_WOERNER } from "./TABLE_WOERNER";

/** NKBA's counter depth and the knee space a top reaches beyond it, metres. */
const COUNTER_DEPTH = { least: 0.508, greatest: 0.635 } as const;
const KNEE_SPACE: number = 0.305;

/**
 * The band of each free dimension of a table, by kind, with the sources they
 * are read at.
 */
export const TABLE_BANDS: typeof AutoMovieArchetypeTable.BANDS = {
  dining: {
    height: AutoMovieArchetypeBand.metres(
      0.71,
      30 * AutoMovieArchetypeUnits.INCH,
      `2010 ADA Standards 902.3, dining surface at least 28 in (710 mm) high (https://www.access-board.gov/ada/), up to the 30 in table of ${TABLE_NKBA}`,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.8,
      1.65,
      `${TABLE_ADM}: dining table 800 mm deep and 800 to 1650 mm long`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.8,
      0.8,
      `${TABLE_ADM}: dining table 800 mm deep`,
    ),
  },
  desk: {
    height: AutoMovieArchetypeBand.metres(
      0.72,
      0.76,
      `${TABLE_EN527}: fixed height desk, 740 mm plus or minus 20`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.6,
      0.8,
      `${TABLE_EN527}: desk top at least 800 mm deep, 600 mm acceptable in some situations`,
    ),
  },
  counter: {
    height: AutoMovieArchetypeBand.metres(
      0.914,
      0.914,
      `${TABLE_NKBA}: 36 in (914 mm) high counters`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      COUNTER_DEPTH.least,
      COUNTER_DEPTH.greatest,
      `${TABLE_NKBA}: 508 to 635 mm deep counter`,
    ),
  },
  coffee: {
    length: AutoMovieArchetypeBand.metres(
      1.05,
      1.05,
      `${TABLE_ADM}: coffee table 500 x 1050 mm`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.5,
      0.5,
      `${TABLE_ADM}: coffee table 500 x 1050 mm`,
    ),
  },
  bar: {
    height: AutoMovieArchetypeBand.metres(1.067, 1.067, TABLE_SEATING),
    depth: AutoMovieArchetypeBand.metres(
      COUNTER_DEPTH.least + KNEE_SPACE,
      COUNTER_DEPTH.greatest + KNEE_SPACE,
      `${TABLE_NKBA}: a 508 to 635 mm deep counter under the top, the top reaching the 305 mm knee space further over it; ${TABLE_SEATING}`,
    ),
  },
  serviceCounter: {
    height: AutoMovieArchetypeBand.metres(0.91, 0.91, TABLE_SERVICE),
    depth: AutoMovieArchetypeBand.metres(0.76, 0.76, TABLE_SERVICE),
  },
  workbench: {
    height: AutoMovieArchetypeBand.metres(
      90 * AutoMovieArchetypeUnits.CENTIMETRE,
      94 * AutoMovieArchetypeUnits.CENTIMETRE,
      `${TABLE_RIMFORSA}: its adjustable height`,
    ),
    length: AutoMovieArchetypeBand.metres(
      120 * AutoMovieArchetypeUnits.CENTIMETRE,
      120 * AutoMovieArchetypeUnits.CENTIMETRE,
      TABLE_RIMFORSA,
    ),
    depth: AutoMovieArchetypeBand.metres(
      63.5 * AutoMovieArchetypeUnits.CENTIMETRE,
      63.5 * AutoMovieArchetypeUnits.CENTIMETRE,
      TABLE_RIMFORSA,
    ),
  },
  pupilDesk: {
    length: AutoMovieArchetypeBand.metres(
      24 * AutoMovieArchetypeUnits.INCH,
      24 * AutoMovieArchetypeUnits.INCH,
      TABLE_SILHOUETTE,
    ),
    depth: AutoMovieArchetypeBand.metres(
      18 * AutoMovieArchetypeUnits.INCH,
      18 * AutoMovieArchetypeUnits.INCH,
      TABLE_SILHOUETTE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      33 * AutoMovieArchetypeUnits.POUND,
      33 * AutoMovieArchetypeUnits.POUND,
      TABLE_SILHOUETTE,
    ),
  },
  altar: {
    height: AutoMovieArchetypeBand.metres(
      40 * AutoMovieArchetypeUnits.INCH,
      40 * AutoMovieArchetypeUnits.INCH,
      TABLE_WOERNER,
    ),
    length: AutoMovieArchetypeBand.metres(
      72 * AutoMovieArchetypeUnits.INCH,
      72 * AutoMovieArchetypeUnits.INCH,
      TABLE_WOERNER,
    ),
    depth: AutoMovieArchetypeBand.metres(
      30 * AutoMovieArchetypeUnits.INCH,
      30 * AutoMovieArchetypeUnits.INCH,
      TABLE_WOERNER,
    ),
  },
};
