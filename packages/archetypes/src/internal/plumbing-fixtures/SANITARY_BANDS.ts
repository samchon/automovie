import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";
import "../../architecture/AutoMovieArchetypeTap";
import { SANITARY_ADA } from "./SANITARY_ADA";
import { SANITARY_BATH } from "./SANITARY_BATH";
import { SANITARY_HIGHLINE } from "./SANITARY_HIGHLINE";
import { SANITARY_KINGSTON } from "./SANITARY_KINGSTON";
import { SANITARY_PRINCETON } from "./SANITARY_PRINCETON";
import { SANITARY_TAP } from "./SANITARY_TAP";

/**
 * The band of each free dimension of createSanitary, by kind.
 */
export const SANITARY_BANDS: Readonly<
  Record<
    AutoMovieArchetypeSanitary.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeSanitary.Dimension, IAutoMovieArchetypeBand>
      >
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
    bowlWidth: AutoMovieArchetypeBand.metres(
      0.406,
      0.406,
      SANITARY_KINGSTON,
    ),
    bowlDepth: AutoMovieArchetypeBand.metres(
      0.254,
      0.254,
      SANITARY_KINGSTON,
    ),
    basinDepth: AutoMovieArchetypeBand.metres(
      0.257,
      0.257,
      SANITARY_KINGSTON,
    ),
    ...SANITARY_TAP,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      12,
      20,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  toilet: {
    seat: AutoMovieArchetypeBand.metres(
      0.43,
      0.485,
      `${SANITARY_ADA} 604.4, the seat 17 to 19 in (430 to 485 mm) above the floor`,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.756,
      0.756,
      SANITARY_HIGHLINE,
    ),
    seatDepth: AutoMovieArchetypeBand.metres(
      0.422,
      0.422,
      SANITARY_HIGHLINE,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.432,
      0.432,
      "American Standard Cadet 3 elongated, nominal 724 x 432 x 768 mm, as a search result gives it; not read",
      true,
    ),
    tankWidth: AutoMovieArchetypeBand.metres(
      0.46,
      0.46,
      SANITARY_HIGHLINE,
    ),
    tankDepth: AutoMovieArchetypeBand.metres(
      0.219,
      0.219,
      SANITARY_HIGHLINE,
    ),
    tankTop: AutoMovieArchetypeBand.metres(
      0.794,
      0.794,
      SANITARY_HIGHLINE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      30,
      45,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  bathtub: {
    rim: AutoMovieArchetypeBand.metres(
      14 * AutoMovieArchetypeUnits.INCH,
      14 * AutoMovieArchetypeUnits.INCH,
      `${SANITARY_BATH}; ${SANITARY_PRINCETON}`,
    ),
    length: AutoMovieArchetypeBand.metres(
      60 * AutoMovieArchetypeUnits.INCH,
      60 * AutoMovieArchetypeUnits.INCH,
      `${SANITARY_BATH}; ${SANITARY_PRINCETON}`,
    ),
    width: AutoMovieArchetypeBand.metres(
      30 * AutoMovieArchetypeUnits.INCH,
      (30 + 1 / 4) * AutoMovieArchetypeUnits.INCH,
      `${SANITARY_PRINCETON} (30 in), to ${SANITARY_BATH} (30-1/4 in)`,
      true,
    ),
    wellLength: AutoMovieArchetypeBand.metres(
      1.238,
      1.238,
      SANITARY_BATH,
    ),
    wellWidth: AutoMovieArchetypeBand.metres(
      0.491,
      0.491,
      SANITARY_BATH,
    ),
    waterDepth: AutoMovieArchetypeBand.metres(
      0.229,
      0.229,
      SANITARY_BATH,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      50,
      140.6,
      `${SANITARY_PRINCETON} (enamelled steel), to ${SANITARY_BATH} (cast iron)`,
      true,
    ),
  },
  shower: {
    interior: AutoMovieArchetypeBand.metres(
      0.915,
      0.915,
      `${SANITARY_ADA} 608.2.1, a transfer shower 36 x 36 in (915 x 915 mm) inside`,
    ),
    wallHeight: AutoMovieArchetypeBand.metres(
      78 * AutoMovieArchetypeUnits.INCH,
      (80 + 7 / 16) * AutoMovieArchetypeUnits.INCH,
      "one-piece 36 x 36 in transfer stalls, 78 in (Aqua Bath) to 80-7/16 in (Frank Webb) high, as search results give them; not read",
      true,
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
    mass: AutoMovieArchetypeBand.of(
      "kg",
      60,
      120,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
