import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

const { FOOT, INCH } = AutoMovieArchetypeUnits;

/**
 * A door's selectable sizes, metres.
 *
 * A lever and a knob share the lock's backset, and a sliding door's pull is set
 * at it. The two widths are those whose clear opening leaves an accessible 32
 * in.
 *
 * @reference ANSI/SDI A250.8-2017,
 *   https://steeldoor.org/wp-content/uploads/2020/02/A250_8-1.pdf: from Table 1
 *   the nominal widths 2 ft 10 in and 3 ft 0 in and heights 6 ft 8 in and 7 ft
 *   0 in, and from section 1.4 the thicknesses 1-3/8 and 1-3/4 in. The table's
 *   other sizes are left out.
 * @reference Schlage, ND Series cut sheet,
 *   https://cdn.shopify.com/s/files/1/0610/8813/7372/files/Schlage_ND_Series_Cut_Sheet.pdf?v=1717757895:
 *   each lever style's width as its grip's length, and its projection; the
 *   standard 2-3/4 in and the optional 2-3/8 in backset.
 */
export const DOOR_SIZES = {
  width: {
    "2ft10in": { figures: { width: 2 * FOOT + 10 * INCH } },
    "3ft0in": { figures: { width: 3 * FOOT } },
  },
  height: {
    "6ft8in": { figures: { height: 6 * FOOT + 8 * INCH } },
    "7ft0in": { figures: { height: 7 * FOOT } },
  },
  thickness: {
    "1-3/8in": { figures: { thickness: (1 + 3 / 8) * INCH } },
    "1-3/4in": { figures: { thickness: (1 + 3 / 4) * INCH } },
  },
  backset: {
    "2-3/8in": { figures: { backset: (2 + 3 / 8) * INCH } },
    "2-3/4in": { figures: { backset: (2 + 3 / 4) * INCH } },
  },
  lever: {
    ATH: {
      figures: { grip: (4 + 9 / 16) * INCH, projection: (3 + 5 / 16) * INCH },
    },
    BRK: {
      figures: { grip: (4 + 15 / 16) * INCH, projection: (3 + 1 / 16) * INCH },
    },
    BRW: {
      figures: { grip: (4 + 1 / 2) * INCH, projection: (3 + 1 / 16) * INCH },
    },
    LAT: {
      figures: { grip: (4 + 1 / 2) * INCH, projection: (3 + 1 / 8) * INCH },
    },
    LON: {
      figures: { grip: (4 + 15 / 16) * INCH, projection: (3 + 1 / 8) * INCH },
    },
    OME: {
      figures: { grip: (5 + 1 / 16) * INCH, projection: (3 + 5 / 16) * INCH },
    },
    RHO: {
      figures: { grip: (4 + 9 / 16) * INCH, projection: (2 + 15 / 16) * INCH },
    },
    SPA: {
      figures: { grip: (4 + 15 / 16) * INCH, projection: (3 + 1 / 2) * INCH },
    },
    TLR: {
      figures: { grip: (4 + 15 / 16) * INCH, projection: 3 * INCH },
    },
  },
} satisfies Readonly<
  Record<
    string,
    Readonly<
      Record<string, IAutoMovieModelOption<AutoMovieArchetypeDoor.Dimension>>
    >
  >
>;
