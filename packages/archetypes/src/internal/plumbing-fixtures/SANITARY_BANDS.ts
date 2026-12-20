import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { SANITARY_ADA } from "./SANITARY_ADA";
import { SANITARY_BATH } from "./SANITARY_BATH";
import { SANITARY_HIGHLINE } from "./SANITARY_HIGHLINE";
import { SANITARY_KINGSTON } from "./SANITARY_KINGSTON";
import { SANITARY_TAP } from "./SANITARY_TAP";

/** The band of each free dimension, by kind. */
export const SANITARY_BANDS: Readonly<
  Record<
    AutoMovieArchetypeSanitary.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeSanitary.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  washbasin: {
    rim: AutoMovieArchetypeBand.metres(
      0.865,
      0.865,
      `${SANITARY_ADA} 606.3, the front of the rim or counter at most 34 in (865 mm) above the floor; the model takes the limit`,
    ),
    width: AutoMovieArchetypeBand.metres(0.54, 0.54, SANITARY_KINGSTON),
    depth: AutoMovieArchetypeBand.metres(0.46, 0.46, SANITARY_KINGSTON),
    bowlWidth: AutoMovieArchetypeBand.metres(0.406, 0.406, SANITARY_KINGSTON),
    bowlDepth: AutoMovieArchetypeBand.metres(0.254, 0.254, SANITARY_KINGSTON),
    basinDepth: AutoMovieArchetypeBand.metres(0.257, 0.257, SANITARY_KINGSTON),
    ...SANITARY_TAP,
  },
  toilet: {
    seat: AutoMovieArchetypeBand.metres(
      0.43,
      0.485,
      `${SANITARY_ADA} 604.4, the seat 17 to 19 in (430 to 485 mm) above the floor`,
    ),
    length: AutoMovieArchetypeBand.metres(0.756, 0.756, SANITARY_HIGHLINE),
    seatDepth: AutoMovieArchetypeBand.metres(0.422, 0.422, SANITARY_HIGHLINE),
    tankWidth: AutoMovieArchetypeBand.metres(0.46, 0.46, SANITARY_HIGHLINE),
    tankDepth: AutoMovieArchetypeBand.metres(0.219, 0.219, SANITARY_HIGHLINE),
    tankTop: AutoMovieArchetypeBand.metres(0.794, 0.794, SANITARY_HIGHLINE),
  },
  bathtub: {
    rim: AutoMovieArchetypeBand.metres(
      14 * AutoMovieArchetypeUnits.INCH,
      14 * AutoMovieArchetypeUnits.INCH,
      SANITARY_BATH,
    ),
    length: AutoMovieArchetypeBand.metres(
      60 * AutoMovieArchetypeUnits.INCH,
      60 * AutoMovieArchetypeUnits.INCH,
      SANITARY_BATH,
    ),
    width: AutoMovieArchetypeBand.metres(30.25 * AutoMovieArchetypeUnits.INCH, 30.25 * AutoMovieArchetypeUnits.INCH, SANITARY_BATH),
    mass: AutoMovieArchetypeBand.of("kg", 140.6, 140.6, SANITARY_BATH),
    wellLength: AutoMovieArchetypeBand.metres(1.238, 1.238, SANITARY_BATH),
    wellWidth: AutoMovieArchetypeBand.metres(0.491, 0.491, SANITARY_BATH),
    waterDepth: AutoMovieArchetypeBand.metres(0.229, 0.229, SANITARY_BATH),
  },
  shower: {
    interior: AutoMovieArchetypeBand.metres(
      0.915,
      0.915,
      `${SANITARY_ADA} 608.2.1, a transfer shower 36 x 36 in (915 x 915 mm) inside`,
    ),
    threshold: AutoMovieArchetypeBand.metres(
      0.013,
      0.013,
      `${SANITARY_ADA} 608.7, a transfer shower's threshold at most 1/2 in (13 mm) high; the model takes the limit`,
    ),
    seat: AutoMovieArchetypeBand.metres(
      0.43,
      0.485,
      `${SANITARY_ADA} 610.3, a shower seat's top 17 to 19 in (430 to 485 mm) above the floor`,
    ),
    seatDepth: AutoMovieArchetypeBand.metres(
      0.38,
      0.405,
      `${SANITARY_ADA} 610.3.1, the seat's front edge 15 to 16 in (380 to 405 mm) from the seat wall`,
    ),
    control: AutoMovieArchetypeBand.metres(
      0.965,
      1.22,
      `${SANITARY_ADA} 608.5.1, a transfer shower's controls 38 to 48 in (965 to 1220 mm) above the shower floor`,
    ),
  },
};
