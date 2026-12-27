import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { noted } from "../authored-measures/noted";
import { SANITARY_ADA } from "./SANITARY_ADA";
import { SANITARY_BATH } from "./SANITARY_BATH";
import { SANITARY_COUNTER } from "./SANITARY_COUNTER";
import { SANITARY_HIGHLINE } from "./SANITARY_HIGHLINE";
import { SANITARY_KINGSTON } from "./SANITARY_KINGSTON";
import { SANITARY_TAP } from "./SANITARY_TAP";
import { SANITARY_UNDERTONE } from "./SANITARY_UNDERTONE";
import type { SanitaryDimension } from "./SanitaryDimension";
import type { SanitaryKind } from "./SanitaryKind";

/**
 * The figures of a published fixture of each kind, and the ranges that the
 * accessibility standard gives.
 */
export const SANITARY_BANDS: Readonly<
  Record<
    SanitaryKind,
    Readonly<
      Partial<Record<SanitaryDimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  washbasin: {
    width: AutoMovieArchetypeBand.value("m", 0.54, SANITARY_KINGSTON),
    depth: AutoMovieArchetypeBand.value("m", 0.46, SANITARY_KINGSTON),
    bowlWidth: AutoMovieArchetypeBand.value("m", 0.406, SANITARY_KINGSTON),
    bowlDepth: AutoMovieArchetypeBand.value("m", 0.254, SANITARY_KINGSTON),
    basinDepth: AutoMovieArchetypeBand.value("m", 0.257, SANITARY_KINGSTON),
    ...SANITARY_TAP,
  },
  kitchenSink: {
    rim: AutoMovieArchetypeBand.value("m", 0.914, SANITARY_COUNTER),
    depth: AutoMovieArchetypeBand.value("m", 0.635, SANITARY_COUNTER),
    width: AutoMovieArchetypeBand.value("m", 0.686, SANITARY_UNDERTONE),
    bowlWidth: AutoMovieArchetypeBand.value("m", 0.54, SANITARY_UNDERTONE),
    bowlDepth: AutoMovieArchetypeBand.value("m", 0.4, SANITARY_UNDERTONE),
    basinDepth: AutoMovieArchetypeBand.value("m", 0.241, SANITARY_UNDERTONE),
    ...SANITARY_TAP,
  },
  toilet: {
    seat: AutoMovieArchetypeBand.metres(
      0.43,
      0.485,
      noted(
        SANITARY_ADA,
        "604.4, the seat 17 to 19 in (430 to 485 mm) above the floor",
      ),
    ),
    length: AutoMovieArchetypeBand.value("m", 0.756, SANITARY_HIGHLINE),
    seatDepth: AutoMovieArchetypeBand.value("m", 0.422, SANITARY_HIGHLINE),
    wallGap: AutoMovieArchetypeBand.value("m", 0.019, SANITARY_HIGHLINE),
    tankWidth: AutoMovieArchetypeBand.value("m", 0.46, SANITARY_HIGHLINE),
    tankDepth: AutoMovieArchetypeBand.value("m", 0.219, SANITARY_HIGHLINE),
    tankTop: AutoMovieArchetypeBand.value("m", 0.794, SANITARY_HIGHLINE),
  },
  bathtub: {
    rim: AutoMovieArchetypeBand.value(
      "m",
      14 * AutoMovieArchetypeUnits.INCH,
      SANITARY_BATH,
    ),
    length: AutoMovieArchetypeBand.value(
      "m",
      60 * AutoMovieArchetypeUnits.INCH,
      SANITARY_BATH,
    ),
    width: AutoMovieArchetypeBand.value(
      "m",
      30.25 * AutoMovieArchetypeUnits.INCH,
      SANITARY_BATH,
    ),
    mass: AutoMovieArchetypeBand.value("kg", 140.6, SANITARY_BATH),
    wellLength: AutoMovieArchetypeBand.value("m", 1.238, SANITARY_BATH),
    wellWidth: AutoMovieArchetypeBand.value("m", 0.491, SANITARY_BATH),
    waterDepth: AutoMovieArchetypeBand.value("m", 0.229, SANITARY_BATH),
  },
  shower: {
    interior: AutoMovieArchetypeBand.value(
      "m",
      0.915,
      noted(
        SANITARY_ADA,
        "608.2.1, a transfer shower 36 x 36 in (915 x 915 mm) inside",
      ),
    ),

    seat: AutoMovieArchetypeBand.metres(
      0.43,
      0.485,
      noted(
        SANITARY_ADA,
        "610.3, a shower seat's top 17 to 19 in (430 to 485 mm) above the floor",
      ),
    ),
    seatDepth: AutoMovieArchetypeBand.metres(
      0.38,
      0.405,
      noted(
        SANITARY_ADA,
        "610.3.1, the seat's front edge 15 to 16 in (380 to 405 mm) from the seat wall",
      ),
    ),
    control: AutoMovieArchetypeBand.metres(
      0.965,
      1.22,
      noted(
        SANITARY_ADA,
        "608.5.1, a transfer shower's controls 38 to 48 in (965 to 1220 mm) above the shower floor",
      ),
    ),
  },
};
