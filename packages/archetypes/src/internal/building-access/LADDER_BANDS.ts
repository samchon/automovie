import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { LADDER_OSHA } from "./LADDER_OSHA";
import { LADDER_QUARTER } from "./LADDER_QUARTER";
import { LADDER_RUNG } from "./LADDER_RUNG";
import { LADDER_RUNGS } from "./LADDER_RUNGS";

/** The bands both kinds share. */
const SHARED = {
  rungs: {
    ...AutoMovieArchetypeBand.of(
      "",
      2,
      LADDER_RUNGS,
      `a ladder has 2 to ${LADDER_RUNGS} rungs`,
    ),
    whole: true,
  },
  spacing: AutoMovieArchetypeBand.metres(
    0.25,
    0.36,
    `${LADDER_OSHA}(b)(2), rungs 10 to 14 in (25 to 36 cm) apart`,
  ),
  rungDiameter: AutoMovieArchetypeBand.metres(0.025, 0.035, LADDER_RUNG, true),
} as const;

/**
 * Inclusive bands for each ladder kind.
 *
 * Both use 2 to 30 rungs, 0.25 to 0.36 m spacing and 0.025 to 0.035 m diameter.
 * `fixed` takes 0.41 to 0.50 m width, 90 degrees pitch and 1.5 to 3 kg per
 * rung. `leaning` takes 0.29 to 0.41 m width, arccos(0.25) in degrees and 0.8 to
 * 1.5 kg per rung.
 */
export const LADDER_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLadder.Kind,
    Readonly<Record<AutoMovieArchetypeLadder.Dimension, IAutoMovieModelBand>>
  >
> = {
  fixed: {
    ...SHARED,
    width: AutoMovieArchetypeBand.metres(
      0.41,
      0.5,
      `${LADDER_OSHA}(b)(4), fixed ladder rungs at least 16 in (41 cm) clear; the upper end is an estimate`,
      true,
    ),
    pitch: AutoMovieArchetypeBand.of(
      "degrees",
      90,
      90,
      `${LADDER_OSHA}(d)(11), a fixed ladder's pitch is at most 90 degrees from the horizontal`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.5,
      3,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  leaning: {
    ...SHARED,
    width: AutoMovieArchetypeBand.metres(
      0.29,
      0.41,
      `${LADDER_OSHA}(b)(4), portable ladder rungs at least 11.5 in (29 cm) clear; the upper end is the fixed ladder's minimum`,
      true,
    ),
    pitch: AutoMovieArchetypeBand.of(
      "degrees",
      LADDER_QUARTER,
      LADDER_QUARTER,
      "29 CFR 1926.1053(b)(5)(i), the foot a quarter of the working length from the wall (https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1053); the angle is the arccosine of one quarter, about 75.5 degrees",
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.8,
      1.5,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
