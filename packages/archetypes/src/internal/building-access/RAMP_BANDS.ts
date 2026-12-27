import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { RAMP_ADA } from "./RAMP_ADA";

/**
 * Accepts slope 1:20 to 1:12 and rise 0.15 to 0.76 m, including both ends.
 */
export const RAMP_BANDS: Readonly<Record<"slope" | "rise", IAutoMovieModelBand>> = {
  slope: AutoMovieArchetypeBand.of(
    "",
    1 / 20,
    1 / 12,
    noted(
      RAMP_ADA,
      "405.2, a ramp run no steeper than 1:12; a surface no steeper than 1:20 is a walk, not a ramp (106.5, the definition of a ramp, not re-read)",
    ),
  ),
  rise: AutoMovieArchetypeBand.of(
    "m",
    0.15,
    0.76,
    noted(
      RAMP_ADA,
      "405.6, a run rises at most 30 in (760 mm); 405.8 requires handrails above 6 in (150 mm), taken as the least rise worth a ramp",
    ),
  ),
};
