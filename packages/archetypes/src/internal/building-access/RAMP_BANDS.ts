import type { AutoMovieArchetypeRamp } from "../../architecture/structure/AutoMovieArchetypeRamp";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { RAMP_ADA } from "./RAMP_ADA";

/**
 * Accepts slope 1:20 to 1:12, rise 0.15 to 0.76 m, width 0.915 to 1.2 m and
 * mass 200 to 600 kg, including both ends.
 */
export const RAMP_BANDS: Readonly<Record<AutoMovieArchetypeRamp.Dimension, IAutoMovieArchetypeBand>> = {
  slope: AutoMovieArchetypeBand.of(
    "",
    1 / 20,
    1 / 12,
    `${RAMP_ADA} 405.2, a ramp run no steeper than 1:12; a surface no steeper than 1:20 is a walk, not a ramp (106.5, the definition of a ramp, not re-read)`,
  ),
  rise: AutoMovieArchetypeBand.of(
    "m",
    0.15,
    0.76,
    `${RAMP_ADA} 405.6, a run rises at most 30 in (760 mm); 405.8 requires handrails above 6 in (150 mm), taken as the least rise worth a ramp`,
  ),
  width: AutoMovieArchetypeBand.of(
    "m",
    0.915,
    1.2,
    `${RAMP_ADA} 405.5, clear width at least 36 in (915 mm); the upper end is an estimate`,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    200,
    600,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
