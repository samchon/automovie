import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { LADDER_OSHA } from "./LADDER_OSHA";
import { LADDER_RUNGS } from "./LADDER_RUNGS";

/** The bands both kinds share. */
const SHARED: Readonly<Record<"spacing" | "rungs", IAutoMovieModelBand>> = {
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
};

/** Inclusive rung count and spacing bands by ladder kind. */
export const LADDER_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLadder.Kind,
    Readonly<Record<"spacing" | "rungs", IAutoMovieModelBand>>
  >
> = {
  fixed: SHARED,
  leaning: SHARED,
};
