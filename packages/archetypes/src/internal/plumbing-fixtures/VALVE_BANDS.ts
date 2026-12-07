import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/** The band of the free dimension. */
export const VALVE_BANDS: Readonly<Record<"mass", IAutoMovieArchetypeBand>> = {
  mass: AutoMovieArchetypeBand.of(
    "kg",
    40,
    90,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
