import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/** The band of the free dimension. */
export const SURFBOARD_BANDS: Readonly<Record<"mass", IAutoMovieArchetypeBand>> = {
  mass: AutoMovieArchetypeBand.of(
    "kg",
    2.5,
    3.5,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
